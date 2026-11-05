// Beispiele für den 3D-Baustein (t:"solid3d" und coord3 mit Körpern/rotatable) – Entwickler-Vorschau (#/dev, Abschnitt „3D-Körper und Raumgeometrie“)
// und Selbsttest. Aufgaben nach den Funden der Gutachter-Runde (Paket A: Körper, Raumgeometrie, Kugel/Gradnetz, Netze); jedes Beispiel zeigt
// eine Variante und, was bewusst fehlt (z. B. der gesuchte Wert). Reine Daten.
import type { Content, NumberGap, Step } from "@app/src/content";
import { circlePts, spherePoint } from "../content/solid3geom";
import type { SampleSpec } from "./devSamples";

const num = (answer: number, extra: Partial<NumberGap> = {}): NumberGap => ({ gap: "number", answer, decimal: true, ...extra });
const step = (instruction: string, content: Content[], hint: string, explanation: string, extra: Partial<Step> = {}): Step => ({ instruction, content, hint, explanation, ...extra });
const sel = (options: string[], answer: number) => ({ gap: "select" as const, options, answer });

/** Würfelbau 4 × 3 × 2 aus Einheitswürfeln */
const block = (nx: number, ny: number, nz: number): [number, number, number][] => {
  const out: [number, number, number][] = [];
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) out.push([x, y, z]);
  return out;
};

const WUERFELBAU: SampleSpec = {
  name: "3D: Würfelbau aus Einheitswürfeln",
  steps: [
    step("Lea baut aus Holzwürfeln (Kante 1 cm) einen lückenlosen Quader. Eine Kante ist 3 cm lang. Wie viele Würfel hat der Bau?", [
      { t: "solid3d", parts: [{ shape: "cubes", cells: block(3, 2, 2) }], dims: [{ from: [-1.5, -1.6, 0], to: [1.5, -1.6, 0], text: "3 cm" }] },
      { t: "text", parts: ["Anzahl: ", num(12, { unit: "Würfel" })] },
    ], "Zähle die Würfel einer Schicht und die Schichten.", "3 · 2 · 2 = 12 Würfel"),
  ],
};

const QUADER_MASSE: SampleSpec = {
  name: "3D: Quader mit Maßen (Kanten beschriftet)",
  steps: [
    step("Berechne das Volumen des Quaders.", [
      { t: "solid3d", parts: [{ shape: "cuboid", a: 18, b: 10, c: 6, labels: { a: "18 cm", b: "10 cm", c: "6 cm" } }] },
      { t: "text", parts: ["V = ", num(1080, { unit: "cm³" })] },
    ], "Länge mal Breite mal Höhe.", "V = 18 · 10 · 6 = 1 080 cm³"),
  ],
};

const SKALIEREN: SampleSpec = {
  name: "3D: Zwei Würfel nebeneinander (Kante verdreifacht)",
  steps: [
    step("Würfel B hat die dreifache Kantenlänge von Würfel A. Wievielmal so groß ist die Oberfläche?", [
      { t: "solid3d", parts: [{ shape: "cube", a: 2, labels: { a: "2 cm" }, name: "A" }, { shape: "cube", a: 6, labels: { a: "6 cm" }, name: "B" }] },
      { t: "text", parts: ["Die Oberfläche von B ist ", num(9), "-mal so groß."] },
    ], "Jede Fläche wird 3 mal so breit und 3 mal so hoch.", "3² = 9"),
  ],
};

const OFFENE_SCHACHTEL: SampleSpec = {
  name: "3D: Offene Schachtel (Deckel gestrichelt)",
  steps: [
    step("Lea beklebt die Schachtel (ohne Deckel) mit Papier. Wie viel Papier braucht sie?", [
      { t: "solid3d", parts: [{ shape: "cuboid", a: 20, b: 10, c: 6, open: true, labels: { a: "20 cm", b: "10 cm", c: "6 cm" } }] },
      { t: "text", parts: ["Papier: ", num(560, { unit: "cm²" })] },
    ], "Fünf Flächen: Boden und vier Seiten.", "20 · 10 + 2 · 20 · 6 + 2 · 10 · 6 = 200 + 240 + 120 = 560 cm²"),
  ],
};

const QUADER_SCHNITT: SampleSpec = {
  name: "3D: Pyramide mit Schnittebene (Schnittfläche bleibt leer)",
  steps: [
    step("Die quadratische Pyramide wird von der Spitze aus senkrecht, parallel zu einer Grundkante, bis zur Grundfläche geschnitten. Welche Form hat die Schnittfläche?", [
      { t: "solid3d", parts: [{ shape: "pyramid", base: { n: 4, a: 4 }, h: 5 }], cuts: [{ p: [0, 0, 0], n: [0, 1, 0], section: false }] },
      { t: "text", parts: ["Schnittfläche: ", sel(["Quadrat", "Rechteck", "gleichschenkliges Dreieck", "Trapez"], 2)] },
    ], "Drehe die Pyramide: Der Schnitt geht durch die Spitze.", "Zwei Seitenkanten und die halbe Grundfläche begrenzen ein gleichschenkliges Dreieck."),
  ],
};

const ABGESAEGT: SampleSpec = {
  name: "3D: Pyramide, Spitze abgesägt (Schnitt parallel zur Grundfläche)",
  steps: [
    step("Von einer Holzpyramide (a = 12 cm, h = 12 cm) wird parallel zur Grundfläche die Spitze abgesägt. Die Spitze ist ein Viertel so hoch wie die ganze Pyramide. Wie groß ist die Grundkante der Spitze?", [
      { t: "solid3d", parts: [{ shape: "pyramid", base: { n: 4, a: 12 }, h: 12, labels: { a: "12 cm", h: "12 cm" } }], cuts: [{ p: [0, 0, 9], n: [0, 0, 1] }] },
      { t: "text", parts: ["a = ", num(3, { unit: "cm" })] },
    ], "Die Spitze ist ähnlich zur ganzen Pyramide mit dem Faktor ¼.", "12 cm · ¼ = 3 cm"),
  ],
};

const RESTKOERPER: SampleSpec = {
  name: "3D: Quader mit Pyramide und Kegel (eingeschrieben)",
  steps: (() => {
    // Quader 7 × 4 × 5 → größte Pyramide (gleiche Grundfläche und Höhe) → größter Kegel mit derselben Höhe (steht auf dem Inkreis, r = 2)
    const fig = (): Content => ({ t: "solid3d", parts: [
      { shape: "cuboid", a: 7, b: 4, c: 5, ghost: true, labels: { a: "7 cm", b: "4 cm", c: "5 cm" } },
      { shape: "pyramid", base: [[-3.5, -2], [3.5, -2], [3.5, 2], [-3.5, 2]], h: 5, ghost: true, color: "muted", at: [0, 0, 0] },
      { shape: "cone", r: 2, h: 5, color: "coral", at: [0, 0, 0] },
    ] });
    const text = "Aus einem Quader aus Gips (7 cm × 4 cm, 5 cm hoch) wird die größte Pyramide herausgearbeitet, daraus der größte Kegel mit derselben Höhe.";
    return [
      step(text + " Berechne das Volumen der Pyramide.", [fig(), { t: "text", parts: ["V ≈ ", num(46.7, { round: 1, unit: "cm³" })] }], "Die Pyramide hat dieselbe Grundfläche und Höhe wie der Quader: V = ⅓ · G · h.", "V = ⅓ · 7 · 4 · 5 ≈ 46,7 cm³"),
      step("Der Kegel steht auf dem größten Kreis im Rechteck der Grundfläche (Durchmesser 4 cm). Berechne sein Volumen.", [fig(), { t: "text", parts: ["V ≈ ", num(20.9, { round: 1, unit: "cm³" })] }], "Der Radius ist halb so groß wie die kürzere Seite: r = 2 cm.", "V = ⅓ · π · 2² · 5 ≈ 20,9 cm³"),
      step("Wie viel Prozent des Gipsquaders (V = 140 cm³) bleiben am Ende als Kegel übrig?", [fig(), { t: "text", parts: ["Anteil: ", num(15, { round: 1, unit: "%" })] }], "Teile das Kegelvolumen durch das Volumen des Quaders.", "20,9 cm³ : 140 cm³ ≈ 0,15 = 15 %"),
    ];
  })(),
};

const BOHRUNG: SampleSpec = {
  name: "3D: Würfel mit durchgehender Bohrung, Zylinder mit Kegel",
  steps: [
    step("Durch einen Würfel mit der Kante 10 cm wird mittig eine Bohrung (Durchmesser 6 cm) gebohrt, von vorn nach hinten durch den ganzen Würfel. Wie groß ist das Volumen des Restkörpers?", [
      { t: "solid3d", parts: [{ shape: "cube", a: 10, hole: { r: 3 }, labels: { a: "10 cm", d: "6 cm" } }] },
      { t: "text", parts: ["V ≈ ", num(717.3, { round: 1, unit: "cm³" })] },
    ], "Würfelvolumen minus Volumen des Zylinders (r = 3 cm, h = 10 cm).", "V = 10³ − π · 3² · 10 ≈ 1 000 − 282,7 = 717,3 cm³"),
    step("Ein Körper besteht aus einem Zylinder mit aufgesetztem Kegel (gleicher Radius).", [
      { t: "solid3d", parts: [{ shape: "cylinder", r: 2, h: 4, labels: { r: "r" } }, { shape: "cone", r: 2, h: 3, onTop: true, labels: { h: "h" } }] },
      { t: "text", parts: ["Der Körper hat ", num(1), " Spitze."] },
    ], "Zähle die Ecken, die keine Kreise sind.", "Eine Spitze oben am Kegel."),
  ],
};

const CAVALIERI: SampleSpec = {
  name: "3D: Cavalieri – gerade und schiefe Pyramide, Quader/Pyramide",
  steps: [
    step("Haben die beiden Pyramiden (gleiche Grundfläche, gleiche Höhe) sicher dasselbe Volumen?", [
      { t: "solid3d", parts: [
        { shape: "pyramid", base: { n: 4, a: 3 }, h: 4, show: ["h"], name: "gerade" },
        { shape: "pyramid", base: { n: 4, a: 3 }, h: 4, apex: [1.5, 1.2], show: ["h"], name: "schief" },
      ] },
      { t: "text", parts: ["Dasselbe Volumen: ", sel(["ja", "nein"], 0)] },
    ], "Gleiche Höhe und gleiche Grundfläche – Cavalieri.", "Alle Schnittflächen in gleicher Höhe sind gleich groß."),
    step("Quader und Pyramide mit gleicher Grundfläche und Höhe – dasselbe Volumen?", [
      { t: "solid3d", parts: [{ shape: "cuboid", a: 3, b: 3, c: 4, show: [] }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 4 }] },
      { t: "text", parts: ["Dasselbe Volumen: ", sel(["ja", "nein"], 1)] },
    ], "Die Schnittflächen sind nicht gleich groß.", "Die Pyramide wird nach oben kleiner, der Quader nicht."),
  ],
};

const ZYLINDER_MANTEL: SampleSpec = {
  name: "3D: Regentonne mit abgewickeltem Mantel",
  steps: [
    step("Die Außenwand der Regentonne (Umfang 2,2 m, Höhe 0,9 m) wird gestrichen. Wie groß ist die Fläche?", [
      { t: "solid3d", parts: [
        { shape: "cylinder", r: 0.35, h: 0.9, color: "accent" },
        { shape: "net", color: "accent", faces: [{ pts: [[0, 0], [2.2, 0], [2.2, 0.9], [0, 0.9]] }], upright: true,
          edgeLabels: [{ face: 0, edge: 0, text: "2,2 m (Umfang)", color: "coral" }, { face: 0, edge: 3, text: "0,9 m (Höhe)", color: "gold" }] },
      ], view: { az: 0, el: 14 } },
      { t: "text", parts: ["Mantel: ", num(1.98, { unit: "m²" })] },
    ], "Der Mantel ist ein Rechteck: Breite = Umfang.", "2,2 m · 0,9 m = 1,98 m²"),
  ],
};

const KUPPEL: SampleSpec = {
  name: "3D: Kuppel (Halbkugel) mit Radius",
  steps: [
    step("Die Kuppel eines Museums (Halbkugel, Radius 2,3 m) wird mit Stahlblech gedeckt. Wie groß ist die Fläche?", [
      { t: "solid3d", parts: [{ shape: "hemisphere", r: 2.3, labels: { r: "2,3 m" } }] },
      { t: "text", parts: ["A ≈ ", num(33.2, { round: 1, unit: "m²" })] },
    ], "Halbe Kugeloberfläche: 2 · π · r².", "2 · π · 2,3² ≈ 33,2 m²"),
  ],
};

const WUERFEL_ZAHLEN: SampleSpec = {
  name: "3D: Würfel mit Zahlen, Tetraeder, Dodekaeder",
  steps: [
    step("Ben würfelt mit dem Tetraeder A (1 bis 4), Lea mit dem Würfel B (2, 2, 2, 8, 8, 8). Bei wie vielen der 24 gleich wahrscheinlichen Paare gewinnt Lea?", [
      { t: "solid3d", parts: [
        { shape: "poly", kind: "tetrahedron", a: 3, faceLabels: ["1", "2", "3", "4"], name: "A" },
        { shape: "cube", a: 2.4, faceLabels: ["2", "2", "2", "8", "8", "8"], name: "B" },
      ] },
      { t: "text", parts: ["Günstige Paare: ", num(15)] },
    ], "Mache eine Tabelle aller 4 · 6 Paare.", "Bei der 8 (3 Flächen) gewinnt Lea gegen jede der 4 Zahlen: 12 Paare; bei der 2 (3 Flächen) nur gegen die 1: 3 Paare; zusammen 15."),
    step("Luca wirft einen Zwölferwürfel (Dodekaeder) mit den Zahlen 1 bis 12. Mit welcher Wahrscheinlichkeit fällt eine durch 3 teilbare Zahl?", [
      { t: "solid3d", parts: [{ shape: "poly", kind: "dodecahedron", a: 2, faceLabels: ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] }] },
      { t: "text", parts: ["Günstige Zahlen: ", num(4)] },
    ], "3, 6, 9, 12.", "4 von 12 = ⅓"),
  ],
};

const STECKBRIEF: SampleSpec = {
  name: "3D: Körper-Steckbrief (Auswahlkarten, nichts markiert)",
  steps: [
    step("Ich habe 8 Ecken, 12 Kanten und 6 Flächen. Welcher Körper bin ich?", [
      { t: "solid3d", parts: [
        { shape: "cube", a: 1.6, name: "A" }, { shape: "pyramid", base: { n: 4, a: 1.6 }, h: 2, name: "B" },
        { shape: "prism", base: { n: 3, a: 1.6 }, h: 2, name: "C" }, { shape: "cylinder", r: 0.8, h: 2, name: "D" },
      ] },
      { t: "solid3d", parts: [
        { shape: "cone", r: 0.8, h: 2, name: "E" }, { shape: "sphere", r: 1, name: "F" }, { shape: "cuboid", a: 2.4, b: 1.2, c: 1.2, name: "G" },
      ] },
      { t: "text", parts: ["Ich bin ", sel(["A", "B", "C", "D", "E", "F", "G"], 0), " oder ", sel(["A", "B", "C", "D", "E", "F", "G"], 6), "."] },
    ], "Zähle am Würfel und am Quader.", "Würfel und Quader haben 8 Ecken, 12 Kanten, 6 Flächen."),
  ],
};

// --- Netze

const rect = (w: number, h: number, x = 0, y = 0): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const ZYL_NETZE: SampleSpec = {
  name: "3D: Netze eines Zylinders (A, B, C zur Auswahl)",
  steps: [
    step("Ein Zylinder hat den Radius 1 dm und die Höhe 4 dm. Welches Netz gehört dazu?", [
      { t: "solid3d", rotatable: false, parts: [
        { shape: "net", of: { body: "cylinder", r: 1, h: 4 }, name: "A" },
        { shape: "net", name: "B", faces: [{ pts: rect(Math.PI, 4) }, { pts: circlePts([1.57, -1], 1, 64).slice(0, 64) }, { pts: circlePts([1.57, 5], 1, 64).slice(0, 64) }] },
        { shape: "net", name: "C", faces: [{ pts: rect(2 * Math.PI, 2) }, { pts: circlePts([3.14, -1], 1, 64).slice(0, 64) }, { pts: circlePts([3.14, 3], 1, 64).slice(0, 64) }] },
      ] },
      { t: "text", parts: ["Das Netz ", sel(["A", "B", "C"], 0), " gehört zum Zylinder."] },
    ], "Das Rechteck ist so breit wie der Umfang des Kreises: 2 · π · 1 dm.", "Breite 2π dm, Höhe 4 dm, zwei Kreise mit r = 1 dm."),
  ],
};

const PYR_NETZE: SampleSpec = {
  name: "3D: Netze einer Pyramide (gleichseitiges Dreieck als Grundfläche)",
  steps: [
    step("Die Pyramide hat ein gleichseitiges Dreieck als Grundfläche. Welches Netz gehört dazu?", [
      { t: "solid3d", rotatable: false, noFold: true, parts: [
        { shape: "net", of: { body: "pyramid", base: { n: 3, a: 2 }, h: 2 }, name: "A" },
        { shape: "net", name: "B", faces: [{ pts: [[0, 0], [2, 0], [1, 1.73]] }, { pts: [[0, 0], [2, 0], [1, -1.9]] }, { pts: [[2, 0], [1, 1.73], [3, 1.9]] }] },
      ] },
      { t: "text", parts: ["Das Netz ", sel(["A", "B"], 0), " gehört zur Pyramide."] },
    ], "Drei Seitendreiecke an der Grundfläche.", "Vier Dreiecke: eine Grundfläche und drei Seiten.", {
      worked: [{ title: "Netz A falten", text: "Die drei Seitendreiecke klappen an den Kanten der Grundfläche hoch und treffen sich in der Spitze. Bei Netz B liegen zwei Dreiecke am selben Punkt – es schließt nicht.", show: [{ t: "solid3d", parts: [{ shape: "net", of: { body: "pyramid", base: { n: 3, a: 2 }, h: 2 }, name: "A" }] }] }],
    }),
  ],
};

const WUERFELNETZ: SampleSpec = {
  name: "3D: Würfel und sein Netz (Schieber „Falten“, Fläche markiert)",
  steps: [
    step("Für ein würfelförmiges Geschenk braucht man ohne Überlappen 6 dm² Papier. Wie lang ist die Kante?", [
      { t: "solid3d", parts: [{ shape: "cube", a: 1 }, { shape: "net", of: { body: "cube", a: 1 }, layout: 4, faceMarks: [1] }], view: { az: 18, el: 52 } },
      { t: "text", parts: ["Kante: ", num(1, { unit: "dm" })] },
    ], "Sechs gleiche Flächen: 6 dm² : 6.", "Eine Fläche ist 1 dm², die Kante 1 dm."),
  ],
};

const ZUSCHNITT: SampleSpec = {
  name: "3D: Zuschnitt eines Blechs mit Eckquadraten (Faltlinien gestrichelt)",
  steps: [
    step("Aus einem Blech (16 cm × 30 cm) wird an jeder Ecke ein Quadrat mit der Seitenlänge x abgeschnitten und der Rand hochgeklappt. Wie lang ist die Grundfläche der Schachtel?", [
      { t: "solid3d", parts: [{ shape: "net", of: { body: "cutout", w: 16, l: 30, x: 3 }, edgeLabels: [{ face: 1, edge: 3, text: "x", color: "coral" }, { face: 0, edge: 0, text: "16 − 2x", color: "blue" }, { face: 0, edge: 1, text: "30 − 2x", color: "gold" }] }] },
      { t: "text", parts: ["Länge = 30 − 2 · x, für x = 3 cm: ", num(24, { unit: "cm" })] },
    ], "Von jeder Seite gehen x cm weg.", "30 − 6 = 24 cm"),
  ],
};

// --- Kugel und Gradnetz

const ERDKUGEL: SampleSpec = {
  name: "3D: Erdkugel mit Gradnetz, Äquator, Breitenkreis 60° N",
  steps: [
    step("Welche Kreise auf der Erdkugel sind Großkreise?", [
      { t: "solid3d", parts: [{ shape: "sphere", r: 3, globe: { grid: 30, poles: true, circles: [{ lat: 60, label: "60° N" }, { lon: 0, full: true, color: "accent" }] } }] },
      { t: "text", parts: ["Der Äquator ist ", sel(["ein Großkreis", "ein Kleinkreis"], 0), "."] },
    ], "Ein Großkreis hat denselben Mittelpunkt wie die Kugel.", "Äquator und alle Längenkreise sind Großkreise, Breitenkreise außer dem Äquator nicht."),
  ],
};

const GROSSKREISWEG: SampleSpec = {
  name: "3D: Weg über den Pol (Großkreis) und Breitenkreisweg",
  steps: [
    step("Ein Langstreckenflug führt von A (60° N, 103° O) nach B (60° N, 77° W) über den Pol. Wie viel länger wäre der Weg entlang des Breitenkreises?", [
      { t: "solid3d", parts: [{ shape: "sphere", r: 3, globe: { grid: false, equator: true, poles: true, points: [{ lat: 60, lon: 103, label: "A" }, { lat: 60, lon: -77, label: "B" }], arcs: [{ from: [60, 103], to: [60, -77], kind: "great", color: "coral" }, { from: [60, 103], to: [60, -77], kind: "parallel", color: "accent", dashed: true }] } }], view: { az: 160, el: 38 } },
      { t: "text", parts: ["Unterschied ≈ ", num(0.52, { round: 2 }), " R"] },
    ], "Über den Pol sind es 2 · 30° = 60°; auf dem Breitenkreis 180° bei Radius R · cos(60°).", "Großkreis: π/3 · R ≈ 1,05 R; Breitenkreis: π · 0,5 R ≈ 1,57 R; Unterschied ≈ 0,52 R."),
  ],
};

const BREITENKREIS_RADIUS: SampleSpec = {
  name: "3D: Breitenkreis 60° N mit Radius im Querschnitt",
  steps: [
    step("Ein Mond hat am Äquator den Umfang 12 000 km. Wie lang ist der Umfang des Breitenkreises 60° N?", (() => {
      const R = 3, c = spherePoint(R, 60, 0), axis: [number, number, number] = [0, 0, c[2]];
      return [
        { t: "solid3d", parts: [{ shape: "sphere", r: R, globe: { grid: false, equator: true, circles: [{ lat: 60 }], center: "M" } }],
          segments: [{ from: [0, 0, 0], to: spherePoint(R, 60, 0), color: "muted" }, { from: axis, to: spherePoint(R, 60, 0), color: "coral" }, { from: [0, 0, 0], to: axis, dashed: true, color: "muted" }],
          rights: [{ at: axis, a: [0, 0, 0], b: spherePoint(R, 60, 0) }] } satisfies Content,
        { t: "text", parts: ["u ≈ ", num(6000, { unit: "km" })] } satisfies Content,
      ];
    })(), "Der Radius des Breitenkreises ist R · cos(60°).", "u = 12 000 km · cos(60°) = 6 000 km"),
  ],
};

const KUGEL_SCHNITT: SampleSpec = {
  name: "3D: Kugel mit Schnittebene und rechtwinkligem Dreieck M-S-P",
  steps: [
    step("Eine kugelförmige Melone hat den Radius 10 cm. Eine Ebene im Abstand 6 cm vom Mittelpunkt schneidet sie in einem Kreis. Wie groß ist sein Radius?", (() => {
      const R = 10, a = 6, r = Math.sqrt(R * R - a * a);
      const M: [number, number, number] = [0, 0, 0], S: [number, number, number] = [0, 0, a], P: [number, number, number] = [0, -r, a];
      return [
        { t: "solid3d", parts: [{ shape: "sphere", r: R }], cuts: [{ p: S, n: [0, 0, 1] }], view: { az: 20, el: 18 },
          points: [{ at: M, label: "M" }, { at: S, label: "S" }, { at: P, label: "P" }], segments: [{ from: M, to: S, color: "coral" }, { from: S, to: P, color: "coral" }, { from: M, to: P, color: "coral" }],
          rights: [{ at: S, a: M, b: P }] } satisfies Content,
        { t: "text", parts: ["r = ", num(8, { unit: "cm" })] } satisfies Content,
      ];
    })(), "Pythagoras im Dreieck M-S-P.", "r = √(10² − 6²) = 8 cm"),
  ],
};

// --- Rotationskörper

const ROT_HOHL: SampleSpec = {
  name: "3D: Rotation einer Fläche zwischen zwei Graphen (Hohlkörper)",
  steps: [
    step("Die Fläche zwischen den Graphen von f und g rotiert um die x-Achse. Es gilt 0 ≤ g(x) ≤ f(x) auf [0; 3].", [
      { t: "coord", xMin: 0, xMax: 3, yMin: 0, yMax: 4, graphs: [{ fn: "sqrt(x)+1.5", label: "f" }, { fn: "sqrt(x)/2", label: "g" }], areas: [{ fn: "sqrt(x)+1.5", g: "sqrt(x)/2", from: 0, to: 3 }] },
      { t: "solid3d", axes: true, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: "sqrt(x)+1.5", inner: "sqrt(x)/2", from: 0, to: 3 }], dims: [{ from: [2, 0, 0], to: [2, 0, Math.sqrt(2) + 1.5], text: "f(x)", color: "coral" }, { from: [2, 0, 0], to: [2, 0, Math.sqrt(2) / 2], text: "g(x)", color: "blue" }] },
      { t: "text", parts: ["Das Volumen entsteht aus V = π · ∫(f² − g²) dx: ", sel(["ja", "nein"], 0)] },
    ], "Außenradius f(x), Innenradius g(x).", "V = π · ∫₀³ (f(x)² − g(x)²) dx"),
  ],
};

const ROT_DEUTEN: SampleSpec = {
  name: "3D: Rotationskörper aus einer Fläche (Schieber „Drehen“)",
  steps: [
    step("Die gefärbte Fläche rotiert um die x-Achse. Welcher Körper entsteht?", [
      { t: "solid3d", axes: true, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: "0.5*x", from: 0, to: 4, sweep: true }] },
      { t: "text", parts: ["Es entsteht ein ", sel(["Kegel", "Zylinder", "Kegelstumpf", "Halbkugel"], 0), "."] },
    ], "Der Radius wächst gleichmäßig von 0.", "Gerade durch den Ursprung: Kegel."),
  ],
};

const ROT_SUMME: SampleSpec = {
  name: "3D: Zylindersumme (Untersumme) im Rotationskörper",
  steps: [
    step("Das Volumen wird mit 4 gleich breiten Zylindern angenähert: Untersumme (die Zylinder liegen innerhalb des Körpers).", [
      { t: "solid3d", axes: true, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: "sqrt(x)", from: 0, to: 4, discs: { n: 4, mode: "under" } }], view: { az: 10, el: 12 } },
      { t: "text", parts: ["Radius der ersten Scheibe (x von 0 bis 1): ", num(0)] },
    ], "Bei der Untersumme zählt der kleinste Radius.", "Der kleinste Radius im ersten Abschnitt ist f(0) = 0."),
  ],
};

const ROT_UNEIGENT: SampleSpec = {
  name: "3D: Rotationskörper, nach rechts unbegrenzt",
  steps: [
    step("Die Fläche unter dem Graphen von f(x) = 2/√x über [1; ∞) rotiert um die x-Achse. Schätze: Hat der Körper ein endliches Volumen?", [
      { t: "solid3d", axes: true, axisNames: ["x", "y", "z"], parts: [{ shape: "revolve", fn: "2/sqrt(x)", from: 1, to: 9, unbounded: true }] },
      { t: "text", parts: ["Endliches Volumen: ", sel(["ja", "nein"], 1)] },
    ], "Berechne ∫ π · 4/x dx.", "∫ 4π/x dx divergiert: kein endliches Volumen."),
  ],
};

const GEFAESS: SampleSpec = {
  name: "3D: Gefäß mit Füllstand (Profil als Punkte)",
  steps: [
    step("Das Gefäß wird gleichmäßig gefüllt. Wie hoch steht die Flüssigkeit?", [
      { t: "solid3d", parts: [{ shape: "revolve", axis: "z", open: true, fill: 1.8, profile: [[0, 0.6], [1, 1.2], [2.2, 1.0], [3.5, 1.6]] }], view: { az: 20, el: 25 } },
      { t: "text", parts: ["Der Füllstand ist ", sel(["niedriger", "höher"], 0), " als die Mitte."] },
    ], "Schau auf die Höhe der Flüssigkeit.", "Die Flüssigkeit steht etwas über der Hälfte."),
  ],
};

// --- Raumgeometrie: coord3 (drehbar) und solid3d mit Achsen

const RAUM_GERADEN: SampleSpec = {
  name: "3D: Zwei Geraden im Raum (drehbar, Lage erst im Drehen erkennbar)",
  steps: [
    step("Die Geraden $g\\colon\\ \\vec{x}=t\\cdot \\begin{pmatrix}1\\\\1\\\\0\\end{pmatrix}$ und $h\\colon\\ \\vec{x}=\\begin{pmatrix}2\\\\0\\\\1\\end{pmatrix}+s\\cdot \\begin{pmatrix}0\\\\1\\\\0\\end{pmatrix}$ sind gezeichnet. Dreh die Ansicht: Von einer Seite sieht es so aus, als würden sie sich treffen. Welche Lage haben g und h wirklich zueinander?", [
      { t: "coord3", rotatable: true, lines: [{ p: [0, 0, 0], u: [1, 1, 0], range: [-0.5, 3.5], label: "g", color: "coral" }, { p: [2, 0, 1], u: [0, 1, 0], range: [-1, 3.5], label: "h", color: "blue" }] },
      { t: "text", parts: ["g und h sind ", sel(["identisch", "parallel", "schneidend", "windschief"], 3), "."] },
    ], "Vergleiche die Richtungsvektoren und prüfe, ob es ein t und ein s mit gleichem Punkt gibt.", "Die Richtungsvektoren sind nicht parallel. Gleichsetzen: x₃: 0 = 1 ist ein Widerspruch – kein gemeinsamer Punkt: windschief."),
  ],
};

const RAUM_SPUR: SampleSpec = {
  name: "3D: Gerade mit Spurpunkten (drehbar)",
  steps: [
    step("Bestimme den Spurpunkt von g in der x₁x₂-Ebene.", [
      { t: "coord3", rotatable: true, lines: [{ p: [4, 2, 3], u: [-1, -1, -1], range: [-0.5, 3.5], label: "g", color: "coral" }], planes: [{ p: [0, -2, 0], u: [5, 0, 0], v: [0, 5, 0] }], points: [{ at: [4, 2, 3], label: "P", place: "ne" }, { at: [1, -1, 0], hollow: true, color: "coral" }] },
      { t: "text", parts: ["t = ", num(3)] },
    ], "x₃ = 0 setzen.", "3 − t = 0 → t = 3, Spurpunkt (1 | −1 | 0)"),
  ],
};

const RAUM_LOT: SampleSpec = {
  name: "3D: Punkt und Gerade, Abstand gesucht (Lotfußpunkt offen)",
  steps: [
    step("Gesucht ist der Abstand des Punktes R(3 | 1 | 2) von der Geraden $g\\colon\\ \\vec{x}=t\\cdot \\begin{pmatrix}1\\\\2\\\\1\\end{pmatrix}$. Der Lotfußpunkt wird nicht gezeigt.", [
      { t: "coord3", rotatable: true, points: [{ at: [3, 1, 2], label: "R", color: "blue" }], lines: [{ p: [0, 0, 0], u: [1, 2, 1], range: [-0.3, 1.6], label: "g", color: "coral" }] },
      { t: "text", parts: ["Der Abstand ist ", num(2.4, { round: 1 }), " LE."] },
    ], "Der Lotfußpunkt F liegt bei t = (OR · u) / (u · u); der Abstand ist |RF|.", "t = 7/6, F = (7/6 | 7/3 | 7/6), |RF| = √210 / 6 ≈ 2,4"),
  ],
};

const RAUM_EBENE_GERADE: SampleSpec = {
  name: "3D: Ebenenstück, Gerade und Normalenvektor, Schnittpunkt offen",
  steps: [
    step("Die Gerade g trifft die Ebene E (Normalenvektor n). Bestimme den Schnittwinkel.", [
      { t: "coord3", rotatable: true, axes: { pos: [5, 4, 4], neg: [0, 0, 2] }, planes: [{ p: [0, 0, 0], u: [4, 0, 0], v: [0, 3, 0], label: "E", color: "blue" }], vectors: [{ at: [1, 2, 0], v: [0, 0, 2], label: "n", color: "accent" }], lines: [{ p: [0, 0, 3], u: [1.5, 1, -1.5], range: [0, 2.8], label: "g", color: "coral" }] },
      { t: "text", parts: ["Der Winkel zwischen g und E liegt zwischen ", num(0), "° und ", num(90), "°."] },
    ], "sin(α) = |u · n| / (|u| · |n|).", "Der Schnittwinkel liegt zwischen 0° und 90°."),
  ],
};

const RAUM_DROHNE: SampleSpec = {
  name: "3D: Gartenhaus mit Satteldach im Koordinatensystem (in m)",
  steps: [
    step("Die beiden Dachflächen eines Gartenhauses liegen in den Ebenen E₁ und E₂. Der First ist die Schnittgerade.", [
      { t: "solid3d", axes: true, parts: [
        { shape: "cuboid", a: 4, b: 6, c: 2, at: [2, 3, 0], hiddenEdges: false },
        { shape: "prism", base: [[-2, 0], [2, 0], [0, 1.5]], h: 6, lying: true, at: [2, 3, 2], color: "muted", hiddenEdges: false },
      ], planes: [
        { points: [[0, 0, 2], [2, 0, 3.5], [2, 6, 3.5], [0, 6, 2]], label: "E₁", color: "blue" },
        { points: [[2, 0, 3.5], [4, 0, 2], [4, 6, 2], [2, 6, 3.5]], label: "E₂", color: "coral" },
      ], segments: [{ from: [2, 0, 3.5], to: [2, 6, 3.5], color: "gold", label: "First" }] },
      { t: "text", parts: ["Der First liegt in ", sel(["E₁ und E₂", "nur E₁"], 0), "."] },
    ], "Der First ist die Schnittgerade beider Ebenen.", "Er liegt in beiden Dachflächen."),
  ],
};

const WALMDACH: SampleSpec = {
  name: "3D: Gartenhaus mit Walmdach (Körper aus Ecken und Flächen)",
  steps: [
    step("Das Dach eines Gartenhauses hat vier Dachflächen. Wie viele Kanten hat das Dach (ohne die Kanten der Grundfläche)?", [
      { t: "solid3d", parts: [
        { shape: "cuboid", a: 6, b: 4, c: 3, hiddenEdges: false },
        { shape: "polyhedron", hiddenEdges: false, at: [0, 0, 3], verts: [[-3, -2, 0], [3, -2, 0], [3, 2, 0], [-3, 2, 0], [-1.5, 0, 1.5], [1.5, 0, 1.5]], faces: [[0, 1, 2, 3], [0, 1, 5, 4], [1, 2, 5], [2, 3, 4, 5], [3, 0, 4]], color: "coral" },
      ], view: { az: 18, el: 30 } },
      { t: "text", parts: ["Kanten: ", num(5)] },
    ], "Der First und vier Gratkanten.", "Ein First und vier Grate = 5 Kanten."),
  ],
};

const RAUM_DREHUNG: SampleSpec = {
  name: "3D: Drehung um die x₁-Achse (Bildpunkt fehlt)",
  steps: [
    step("Drehung um die x₁-Achse um 90°, gegen den Uhrzeigersinn von der Spitze der Achse aus gesehen. Wo landet P?", [
      { t: "coord3", rotatable: true, points: [{ at: [0, 3, 1], label: "P" }], vectors: [{ v: [0, 3, 1], label: "$\\vec{p}$" }] },
      { t: "text", parts: ["P' hat die x₃-Koordinate ", num(3)] },
    ], "x₂ wird zu x₃.", "(0 | 3 | 1) → (0 | −1 | 3)"),
  ],
};

// --- Bildreihe (figrow) und Gegenstandsbilder (object), Phase 2 P0 (E4, E6)

/** Bildreihe: drei Körperpaare nebeneinander (am Handy zwei je Zeile), Antworten je Paar in der Tabelle */
const CAVALIERI_REIHE: SampleSpec = {
  name: "3D: Bildreihe – drei Körperpaare (Cavalieri)",
  steps: [
    step("Haben die beiden Körper eines Paares (gleiche Grundfläche, gleiche Höhe) sicher dasselbe Volumen?", [
      { t: "figrow", cols: 3, items: [
        { label: "Paar 1", content: { t: "solid3d", parts: [{ shape: "pyramid", base: { n: 4, a: 3 }, h: 4, show: ["h"] }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 4, apex: [1.5, 1.2], show: ["h"] }] } },
        { label: "Paar 2", content: { t: "solid3d", parts: [{ shape: "cuboid", a: 3, b: 3, c: 4, show: [] }, { shape: "pyramid", base: { n: 4, a: 3 }, h: 4 }] } },
        { label: "Paar 3", content: { t: "solid3d", parts: [{ shape: "cylinder", r: 1.5, h: 4 }, { shape: "cone", r: 1.5, h: 4 }] } },
      ] },
      { t: "table", head: [["Paar"], ["dasselbe Volumen?"]], rows: [[["Paar 1"], [sel(["ja", "nein"], 0)]], [["Paar 2"], [sel(["ja", "nein"], 1)]], [["Paar 3"], [sel(["ja", "nein"], 1)]]] },
    ], "Vergleiche die Schnittflächen in gleicher Höhe.", "Paar 1: gleiche Grundfläche und Höhe, alle Schnittflächen gleich groß (Cavalieri). Paar 2 und 3: Pyramide und Kegel werden nach oben kleiner, Quader und Zylinder nicht."),
  ],
};

/** Gegenstandsbilder: Gegenstände (Bildreihe) den Grundkörpern zuordnen (Grundkörper als 3D-Karten) */
const GEGENSTAENDE: SampleSpec = {
  name: "3D: Gegenstände den Grundkörpern zuordnen (Gegenstandsbilder)",
  steps: [
    step("Welchem Grundkörper sieht der Gegenstand ähnlich? Ordne zu.", [
      { t: "figrow", items: [
        { label: "Satteldach", content: { t: "object", name: "satteldach" } },
        { label: "Milchtüte", content: { t: "object", name: "milchtuete" } },
        { label: "Stiftedose", content: { t: "object", name: "stiftedose" } },
        { label: "Schultüte", content: { t: "object", name: "schultuete" } },
      ] },
      {
        t: "match", left: ["Satteldach", "Milchtüte", "Stiftedose", "Schultüte"], right: ["A", "B", "C", "D", "E"], answer: [2, 0, 4, 1],
        rightCards: [
          { t: "solid3d", parts: [{ shape: "cuboid", a: 1.4, b: 1.4, c: 2.4 }] },
          { t: "solid3d", parts: [{ shape: "cone", r: 0.9, h: 2.4 }] },
          { t: "solid3d", parts: [{ shape: "prism", base: { n: 3, a: 2 }, h: 2.4 }] },
          { t: "solid3d", parts: [{ shape: "cylinder", r: 0.9, h: 2.2 }] },
          { t: "solid3d", parts: [{ shape: "prism", base: { n: 6, a: 0.9 }, h: 2.2 }] },
        ],
      },
    ], "Achte auf die Flächen: rund oder eben? Dreiecke, Rechtecke, Sechsecke? Gibt es eine Spitze?", "Satteldach: dreiseitiges Prisma · Milchtüte: Quader · Stiftedose: sechsseitiges Prisma · Schultüte: Kegel; der Zylinder bleibt übrig."),
  ],
};

export const SOLID3_SAMPLE_SPECS: SampleSpec[] = [
  WUERFELBAU, QUADER_MASSE, SKALIEREN, OFFENE_SCHACHTEL, QUADER_SCHNITT, ABGESAEGT, RESTKOERPER, BOHRUNG, CAVALIERI, ZYLINDER_MANTEL, KUPPEL,
  WUERFEL_ZAHLEN, STECKBRIEF, ZYL_NETZE, PYR_NETZE, WUERFELNETZ, ZUSCHNITT, ERDKUGEL, GROSSKREISWEG, BREITENKREIS_RADIUS, KUGEL_SCHNITT,
  ROT_HOHL, ROT_DEUTEN, ROT_SUMME, ROT_UNEIGENT, GEFAESS, RAUM_GERADEN, RAUM_SPUR, RAUM_LOT, RAUM_EBENE_GERADE, RAUM_DROHNE, WALMDACH, RAUM_DREHUNG, CAVALIERI_REIHE, GEGENSTAENDE,
];
