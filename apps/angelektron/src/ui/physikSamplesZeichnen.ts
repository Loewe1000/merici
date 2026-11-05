// Beispiele für die Zeichenformate der Physik (Entwickler-Vorschau #/dev und Selbsttest „beispiele“): Kraftpfeile, Zeigerdarstellung,
// Feldlinien, Dreifinger-Regel. Noch keine Katalog-Blöcke; die Aufgaben stehen hier, bis die Kataloge sie nutzen.
import type { Content, DreifingerGap, FeldQuelle, KraftGap, KraftSzene, PfeilAnzeige, Step, ZeigerGap } from "../content";
import type { SampleSpec } from "@schule/luecken/src/ui/devSamples";
import { schiefeEbene } from "../content/physik/kraft";
import { bildGap, kompassGap, richtungGap } from "../content/physik/feldcheck";
import { kettenZiele, zeigerKette, zeigerVektor } from "../content/physik/zeigercheck";
import { vektorMath } from "../content/physik/pfeile";
import { einheitTex } from "../content/physik/formelLatex";

const step = (instruction: string, content: Content[], hint: string, explanation: string): Step => ({ instruction, content, hint, explanation });
const vm = vektorMath;
/** Größe gesetzt: "6 N" */
const gr = (zahl: string, einheit: string) => `$${zahl}\\,${einheitTex(einheit)}$`;

// ---------------------------------------------------------------------------
// Kraftpfeile

const MASS_2N = { je: 2, einheit: "N" } as const;

/** Buch auf dem Tisch: Körper 0 = Buch, Körper 1 = Tisch */
const BUCH: Pick<KraftSzene, "breite" | "hoehe" | "koerper" | "punkte"> = {
  breite: 10, hoehe: 7,
  koerper: [{ art: "kasten", x: 5, y: 4, b: 3.6, h: 2, name: "Buch" }, { art: "platte", x: 5, y: 2.5, b: 9, h: 1, name: "Tisch" }],
  punkte: [[5, 4]],
};
const paar = (name: string, koerper: number, von: [number, number], dx: number, dy: number, farbe: PfeilAnzeige["farbe"]): PfeilAnzeige => ({ name, von, dx, dy, farbe, koerper });
const BUCH_PFEILE: PfeilAnzeige[] = [paar("F_G", 0, [4.2, 4], 0, -2, 1), paar("F_N", 0, [5.8, 3], 0, 2, 2), paar("F_D", 1, [5.8, 3], 0, -2, 3)];

const gwKraft = (ziele: KraftGap["ziele"], extra: Partial<KraftGap> = {}): KraftGap => ({ gap: "kraftpfeile", modus: "zeichnen", ziele, masstab: `1 Kästchen entspricht ${gr("2", "N")}`, ...extra });

const KRAFT_BUCH: SampleSpec = {
  name: "Kraftpfeile zeichnen: Gewichtskraft und Normalkraft (Buch auf dem Tisch)",
  steps: [
    step(`Ein Buch liegt auf dem Tisch. Es wiegt ${gr("4", "N")}. Zeichne die Gewichtskraft ${vm("F_G")} als Pfeil. Tippe den Angriffspunkt an und ziehe die Spitze.`, [
      { t: "kraftpfeile", szene: { ...BUCH, masstab: MASS_2N }, draw: gwKraft([{ name: "F_G", von: [5, 4], dx: 0, dy: -2 }]) },
    ], "Die Gewichtskraft greift im Schwerpunkt an und zeigt zur Erde. Ein Kästchen entspricht 2 N.", `Das Buch wiegt ${gr("4", "N")}, das sind zwei Kästchen. ${vm("F_G")} beginnt im Schwerpunkt und zeigt zwei Kästchen nach unten.`),
    step(`Das Buch ruht. Zeichne die Kraft ${vm("F_N")}, die der Tisch auf das Buch ausübt, damit Gleichgewicht herrscht.`, [
      { t: "kraftpfeile", szene: { ...BUCH, masstab: MASS_2N, pfeile: [{ name: "F_G", von: [5, 4], dx: 0, dy: -2, farbe: 1 }] }, draw: gwKraft([{ name: "F_N", von: [5, 4], dx: 0, dy: 2 }]) },
    ], "Im Gleichgewicht ist die Kraft nach oben genauso groß wie die Gewichtskraft nach unten.", `${vm("F_N")} ist so lang wie ${vm("F_G")} und zeigt entgegengesetzt, also zwei Kästchen nach oben.`),
    step(`Der Tisch trägt das Buch (${vm("F_N")} auf das Buch), das Buch drückt auf den Tisch (${vm("F_D")} auf den Tisch). Tippe die zwei Pfeile an, die ein Wechselwirkungspaar bilden.`, [
      { t: "kraftpfeile", szene: { ...BUCH, masstab: MASS_2N, pfeile: BUCH_PFEILE }, draw: { gap: "kraftpfeile", modus: "waehlen", waehlen: { art: "wechselwirkung", pfeile: BUCH_PFEILE.map((p) => ({ name: p.name!, koerper: p.koerper!, dx: p.dx, dy: p.dy })), richtig: [1, 2] } } },
    ], "Bei einer Wechselwirkung wirkt die eine Kraft auf den einen Körper und die Gegenkraft auf den anderen.", `${vm("F_N")} wirkt auf das Buch, ${vm("F_D")} wirkt auf den Tisch: zwei Körper, gleich groß, entgegengesetzt. ${vm("F_G")} und ${vm("F_N")} wirken beide auf das Buch und halten es im Gleichgewicht.`),
    step(`Tippe die zwei Pfeile an, die am Buch im Kräftegleichgewicht stehen.`, [
      { t: "kraftpfeile", szene: { ...BUCH, masstab: MASS_2N, pfeile: BUCH_PFEILE }, draw: { gap: "kraftpfeile", modus: "waehlen", waehlen: { art: "gleichgewicht", pfeile: BUCH_PFEILE.map((p) => ({ name: p.name!, koerper: p.koerper!, dx: p.dx, dy: p.dy })), richtig: [0, 1] } } },
    ], "Im Gleichgewicht wirken die Kräfte am selben Körper und heben sich auf.", `${vm("F_G")} und ${vm("F_N")} greifen beide am Buch an, sind gleich lang und entgegengesetzt. Sie heben sich auf.`),
  ],
};

const F1: PfeilAnzeige = { name: "F_1", von: [3, 2], dx: 3, dy: 0, farbe: 1 };
const F2: PfeilAnzeige = { name: "F_2", von: [3, 2], dx: 0, dy: 2, farbe: 3 };
const KUGEL: Pick<KraftSzene, "breite" | "hoehe" | "koerper"> = { breite: 10, hoehe: 6, koerper: [{ art: "kugel", x: 3, y: 2, b: 0.8 }] };
const KRAFT_ADDIEREN: SampleSpec = {
  name: "Kraftpfeile addieren: aneinanderhängen, Parallelogramm, Gleichgewicht",
  steps: [
    step(`Zwei Kräfte ziehen an der Kugel: ${vm("F_1")} mit ${gr("6", "N")} nach rechts und ${vm("F_2")} mit ${gr("4", "N")} nach oben. Hänge ${vm("F_2")} an die Spitze von ${vm("F_1")}: Zeichne den Pfeil ${vm("F_2")} noch einmal, beginnend an der Spitze von ${vm("F_1")}.`, [
      { t: "kraftpfeile", szene: { ...KUGEL, masstab: MASS_2N, pfeile: [F1, F2], punkte: [[3, 2], [6, 2]] }, draw: gwKraft([{ name: "F_2", von: [6, 2], dx: 0, dy: 2 }]) },
    ], "Beim Aneinanderhängen beginnt der zweite Pfeil dort, wo der erste endet. Länge und Richtung bleiben gleich.", `Der zweite Pfeil wird verschoben, nicht verändert. Er beginnt an der Spitze von ${vm("F_1")}.`),
    step(`Zeichne die Ersatzkraft ${vm("F_res")}. Sie beginnt an der Kugel und endet an der Ecke des Parallelogramms.`, [
      { t: "kraftpfeile", szene: { ...KUGEL, masstab: MASS_2N, pfeile: [F1, F2], hilfslinien: "parallelogramm", punkte: [[3, 2]] }, draw: gwKraft([{ name: "F_res", von: [3, 2], dx: 3, dy: 2 }]) },
    ], "Die Ersatzkraft zeigt vom Angriffspunkt zur gegenüberliegenden Ecke des Parallelogramms.", `Das Parallelogramm hat die Ecke bei drei Kästchen nach rechts und zwei nach oben. ${vm("F_res")} zeigt dorthin.`),
    step(`Die Kugel soll in Ruhe bleiben. Zeichne die dritte Kraft ${vm("F_3")}, die zusammen mit ${vm("F_1")} und ${vm("F_2")} Gleichgewicht ergibt.`, [
      { t: "kraftpfeile", szene: { ...KUGEL, masstab: MASS_2N, pfeile: [F1, F2], punkte: [[3, 2]] }, draw: gwKraft([{ name: "F_3", von: [3, 2], dx: -3, dy: -2 }]) },
    ], "Die dritte Kraft ist so groß wie die Ersatzkraft und zeigt in die entgegengesetzte Richtung.", `Die Summe aller drei Kräfte muss null sein. ${vm("F_3")} ist der Gegenpfeil zur Ersatzkraft: drei Kästchen nach links, zwei nach unten.`),
  ],
};

const eb30 = schiefeEbene(30, 6, MASS_2N);
const eb40 = schiefeEbene(40, 6, MASS_2N);
const KRAFT_ZERLEGEN: SampleSpec = {
  name: "Kraftpfeile zerlegen: schiefe Ebene (Hangabtriebskraft und Normalkraft)",
  steps: [
    step(`Ein Klotz mit der Gewichtskraft ${vm("F_G")} (${gr("12", "N")}) steht auf einer schiefen Ebene mit 30°. Zerlege ${vm("F_G")} in die Hangabtriebskraft ${vm("F_H")} (parallel zur Ebene, bergab) und die Normalkraft ${vm("F_N")} (senkrecht zur Ebene). Beide beginnen im Schwerpunkt.`, [
      { t: "kraftpfeile", szene: eb30.szene, draw: gwKraft(eb30.ziele) },
    ], "Zeichne die beiden Komponenten so, dass sie ein Rechteck mit der Gewichtskraft als Diagonale bilden: eine Seite parallel zur Ebene, die andere senkrecht dazu.", `${vm("F_H")} liegt auf der Ebene und zeigt bergab, ${vm("F_N")} steht senkrecht auf der Ebene und zeigt in sie hinein. Zusammen ergeben sie wieder ${vm("F_G")}.`),
    step(`Jetzt 40°: Tippe zuerst den Angriffspunkt (den Schwerpunkt des Klotzes) an, dann zeichne ${vm("F_H")} und ${vm("F_N")} wie eben. Die Gewichtskraft ${vm("F_G")} ist eingezeichnet.`, [
      { t: "kraftpfeile", szene: eb40.szene, draw: gwKraft(eb40.ziele.map((z) => ({ ...z, fest: false })), { tolWinkel: 10 }) },
    ], "Bei einem steileren Winkel wird die Hangabtriebskraft länger und die Normalkraft kürzer.", `Je steiler die Ebene, desto größer ist ${vm("F_H")} und desto kleiner ist ${vm("F_N")}.`),
  ],
};

// ---------------------------------------------------------------------------
// Zeigerdarstellung

const zg = (ziele: ZeigerGap["ziele"], extra: Partial<ZeigerGap> = {}): ZeigerGap => ({ gap: "zeiger", ziele, ...extra });
const Z1 = zeigerVektor(3, 120), Z2 = zeigerVektor(2, 210);
const ZEIGER_DREHEN: SampleSpec = {
  name: "Zeiger drehen: Phase einstellen",
  steps: [
    step(`Der Zeiger ${vm("Z_1")} (Länge 3) hat die Phase 120°, der Zeiger ${vm("Z_2")} (Länge 2) die Phase 210°. Die Phase zählt gegen den Uhrzeigersinn von der waagerechten Achse nach rechts. Stelle beide Zeiger ein: Tippe ins Bild oder ziehe die Spitze.`, [
      { t: "zeiger", szene: { radius: 3 }, draw: zg([{ name: "Z_1", von: [0, 0], dx: Z1[0], dy: Z1[1], fest: true, kreis: true }, { name: "Z_2", von: [0, 0], dx: Z2[0], dy: Z2[1], fest: true, kreis: true }]) },
    ], "Die Spitze rastet auf dem Kreis ein. Eine Viertelumdrehung sind 90°, eine halbe 180°.", `120° liegt zwischen 90° (oben) und 180° (links). 210° liegt 30° hinter der linken Achse, also links unten.`),
  ],
};
const KETTE_ZEIGER = [{ name: "Z_1", laenge: 3, phase: 0 }, { name: "Z_2", laenge: 3, phase: 90 }];
const kette = zeigerKette(KETTE_ZEIGER);
const ZEIGER_KETTE: SampleSpec = {
  name: "Zeigerkette: aneinanderhängen, resultierender Zeiger, Intensität",
  steps: [
    step(`Zwei Zeiger haben die Länge 3. ${vm("Z_1")} hat die Phase 0°, ${vm("Z_2")} die Phase 90°. Hänge sie aneinander: ${vm("Z_1")} liegt schon, zeichne ${vm("Z_2")} an seine Spitze (nur die Spitze setzen).`, [
      { t: "zeiger", szene: { radius: 4, pfeile: [{ name: "Z_1", von: [0, 0], dx: 3, dy: 0, farbe: 1 }] }, draw: zg(kettenZiele([KETTE_ZEIGER[1]!], [3, 0])) },
    ], "Der zweite Zeiger beginnt an der Spitze des ersten. Phase 90° heißt: senkrecht nach oben.", `${vm("Z_2")} hat die Phase 90° und zeigt nach oben. Er beginnt bei der Spitze von ${vm("Z_1")}.`),
    step(`Zeichne den resultierenden Zeiger ${vm("Z_res")} vom Mittelpunkt bis zur Spitze der Kette.`, [
      { t: "zeiger", szene: { radius: 4, pfeile: [{ name: "Z_1", von: [0, 0], dx: 3, dy: 0, farbe: 1 }, { name: "Z_2", von: [3, 0], dx: 0, dy: 3, farbe: 3 }] }, draw: zg([{ name: "Z_res", von: [0, 0], dx: kette.resultierend[0], dy: kette.resultierend[1], fest: true }]) },
    ], "Der resultierende Zeiger verbindet den Anfang der Kette mit ihrem Ende.", `${vm("Z_res")} geht von (0|0) nach (3|3). Seine Länge ist $3\\sqrt{2}$ und seine Phase 45°.`),
    step(`Die Intensität ist proportional zur Länge zum Quadrat. Ein einzelner Zeiger ${vm("Z_1")} gibt die Intensität $I_1$. Wie viel Mal so groß ist die Intensität des resultierenden Zeigers ${vm("Z_res")}?`, [
      { t: "zeiger", szene: { radius: 4, pfeile: [{ name: "Z_1", von: [0, 0], dx: 3, dy: 0, farbe: 1 }, { name: "Z_2", von: [3, 0], dx: 0, dy: 3, farbe: 3 }, { name: "Z_res", von: [0, 0], dx: 3, dy: 3, farbe: 2 }] } },
      { t: "text", parts: [`Die Intensität von ${vm("Z_res")} ist das `, { gap: "number", answer: 2 }, `-Fache von $I_1$.`] },
    ], `Rechne mit dem Quadrat der Länge. Die Länge von ${vm("Z_1")} ist 3, die von ${vm("Z_res")} ist $3\\sqrt{2}$.`, `$I \\sim L^2$: $(3\\sqrt{2})^2 = 18$ und $3^2 = 9$. Das Verhältnis ist $18 : 9 = 2$.`),
  ],
};

// ---------------------------------------------------------------------------
// Feldlinien

const stabL: FeldQuelle = { art: "stab", nord: "links" };
const FELD_BILD: SampleSpec = {
  name: "Feldlinien: Bild wählen (Stabmagnet, Nordpol links)",
  steps: [
    step(`Der Nordpol des Stabmagneten liegt links. Welches Bild zeigt sein Magnetfeld richtig?`, [
      { t: "feldlinien", draw: bildGap([{ art: "hufeisen", nord: "links" }, { ...stabL, umgekehrt: true }, stabL, { art: "kondensator", plus: "oben" }], 2) },
    ], "Außerhalb des Magneten verlaufen die Feldlinien vom Nordpol (rot) zum Südpol (grün).", "Die Feldlinien verlassen den Magneten am Nordpol und kehren am Südpol zurück. Das Bild mit dem Nordpol links und den Pfeilen vom Nordpol weg ist richtig."),
  ],
};
const richtungStep = (instruction: string, q: FeldQuelle, hint: string, explanation: string, anzahl = 3): Step =>
  step(instruction, [{ t: "feldlinien", quelle: q, draw: richtungGap(q, anzahl) }], hint, explanation);
const FELD_RICHTUNG: SampleSpec = {
  name: "Feldlinien: Richtung ergänzen (Magnet, Leiter mit Rechte-Hand-Regel, Spule, Kondensator, Ladungen)",
  steps: [
    richtungStep("Ergänze die Richtung der Feldlinien des Stabmagneten (Nordpol links). Tippe jede Marke an, bis der Pfeil richtig zeigt.", stabL, "Außen verlaufen die Feldlinien vom Nordpol zum Südpol.", "Außerhalb des Magneten zeigen alle Pfeile vom Nordpol weg und zum Südpol hin."),
    richtungStep("Durch den Leiter fließt Strom aus der Zeichenebene heraus (⊙). Ergänze die Richtung der Feldlinien mit der Rechte-Hand-Regel.", { art: "leiter", strom: "heraus" }, "Daumen der rechten Hand in Stromrichtung, die Finger krümmen sich in Feldrichtung.", "Zeigt der Daumen zu dir (aus der Ebene heraus), krümmen sich die Finger gegen den Uhrzeigersinn."),
    richtungStep("Jetzt fließt der Strom in die Zeichenebene hinein (⊗). Ergänze die Richtung der Feldlinien.", { art: "leiter", strom: "hinein" }, "Daumen von dir weg: Die Finger krümmen sich im Uhrzeigersinn.", "Zeigt der Daumen von dir weg (in die Ebene hinein), laufen die Feldlinien im Uhrzeigersinn."),
    richtungStep("Die Spule wird von Strom durchflossen, der vorne nach oben fließt. Ergänze die Richtung der Feldlinien.", { art: "spule", vorne: "oben" }, "Finger der rechten Hand in Stromrichtung, der Daumen zeigt zum Nordpol.", "Fließt der Strom vorne nach oben, zeigt der Daumen nach links: Der Nordpol liegt links, außen laufen die Linien von links nach rechts um die Spule."),
    richtungStep("Die obere Platte des Kondensators ist positiv. Ergänze die Richtung der elektrischen Feldlinien.", { art: "kondensator", plus: "oben" }, "Elektrische Feldlinien verlaufen von Plus nach Minus.", "Die Linien beginnen an der positiven Platte und enden an der negativen: von oben nach unten."),
    richtungStep("Eine positive und eine negative Punktladung stehen nebeneinander. Ergänze die Richtung der Feldlinien.", { art: "ladungen", ladungen: ["+", "-"] }, "Elektrische Feldlinien beginnen an positiven und enden an negativen Ladungen.", "Alle Linien laufen von der positiven (links) zur negativen Ladung (rechts)."),
  ],
};
const FELD_KOMPASS: SampleSpec = {
  name: "Feldlinien: Kompassnadeln drehen (Stabmagnet, Erde, Spule, Leiter)",
  steps: [
    step("Drehe die Kompassnadeln um den Stabmagneten (Nordpol links) in die Feldrichtung. Der rote Teil ist der Nordpol der Nadel.", [
      { t: "feldlinien", quelle: stabL, draw: kompassGap(stabL) },
    ], "Die Nadel stellt sich entlang der Feldlinie ein, ihr roter Nordpol zeigt in Feldrichtung.", "Der Nordpol der Nadel zeigt zum Südpol des Magneten. Die Nadel liegt immer tangential an der Feldlinie."),
    step("Drehe die Nadeln im Magnetfeld der Erde in die Feldrichtung.", [
      { t: "feldlinien", quelle: { art: "erde" }, draw: kompassGap({ art: "erde" }) },
    ], "Die Feldlinien laufen außen vom geografischen Süden zum geografischen Norden.", "Der Nordpol der Kompassnadel zeigt zum geografischen Norden. Dort liegt der magnetische Südpol der Erde."),
    step("Die Spule hat den Nordpol links. Drehe die Nadeln in die Feldrichtung. Die erste Nadel steckt in der Spule.", [
      { t: "feldlinien", quelle: { art: "spule", vorne: "oben" }, draw: kompassGap({ art: "spule", vorne: "oben" }) },
    ], "Im Inneren der Spule verlaufen die Feldlinien vom Südpol zum Nordpol.", "Innen zeigt das Feld zum Nordpol der Spule (nach links), außen vom Nordpol weg."),
    step("Strom fließt aus der Zeichenebene heraus (⊙). Drehe die Nadeln um den Leiter in die Feldrichtung.", [
      { t: "feldlinien", quelle: { art: "leiter", strom: "heraus" }, draw: kompassGap({ art: "leiter", strom: "heraus" }) },
    ], "Die Feldlinien sind Kreise um den Leiter. Die Nadel liegt tangential an einem Kreis.", "Bei Strom aus der Ebene heraus laufen die Feldlinien gegen den Uhrzeigersinn: oben nach links, rechts nach oben."),
  ],
};

// ---------------------------------------------------------------------------
// Dreifinger-Regel

const df = (instruction: string, gap: DreifingerGap, hint: string, explanation: string, stromName?: string): Step =>
  step(instruction, [{ t: "dreifinger", draw: gap, ...(stromName ? { stromName } : {}) }], hint, explanation);
// Indizes: 0 oben, 1 unten, 2 links, 3 rechts, 4 hinein, 5 heraus
const DREIFINGER: SampleSpec = {
  name: "Dreifinger-Regel: Kraft, Feld und Bewegung (auch Elektron)",
  steps: [
    df("Ein positiv geladenes Teilchen bewegt sich nach rechts durch ein Magnetfeld, das in die Zeichenebene hinein zeigt (⊗). In welche Richtung wirkt die Kraft?", { gap: "dreifinger", ladung: "positiv", gegeben: { strom: 3, feld: 4 }, gesucht: ["kraft"] },
      "Rechte Hand: Daumen in Bewegungsrichtung, Zeigefinger in Feldrichtung, der Mittelfinger zeigt die Kraft.", "Daumen nach rechts, Zeigefinger von dir weg (hinein): Der Mittelfinger zeigt nach oben.", "Teilchen"),
    df("Ein Elektron bewegt sich nach oben durch ein Magnetfeld, das aus der Zeichenebene herauszeigt (⊙). In welche Richtung wirkt die Kraft?", { gap: "dreifinger", ladung: "negativ", gegeben: { strom: 0, feld: 5 }, gesucht: ["kraft"] },
      "Wende die Regel wie für eine positive Ladung an und kehre dann um, denn das Elektron ist negativ.", "Für eine positive Ladung käme die Kraft nach rechts heraus. Das Elektron ist negativ: Die Kraft zeigt nach links.", "Elektron"),
    df("Ein positives Teilchen fliegt nach rechts und wird nach oben abgelenkt. In welche Richtung zeigt das Magnetfeld?", { gap: "dreifinger", ladung: "positiv", gegeben: { strom: 3, kraft: 0 }, gesucht: ["feld"] },
      "Daumen nach rechts (Bewegung), Mittelfinger nach oben (Kraft): Wohin muss der Zeigefinger zeigen?", "Der Zeigefinger zeigt von dir weg, in die Zeichenebene hinein (⊗).", "Teilchen"),
    df("Im Leiter fließt der Strom nach rechts, das Magnetfeld zeigt nach oben. Wähle die Richtung der Kraft auf den Leiter.", { gap: "dreifinger", ladung: "positiv", gegeben: { strom: 3, feld: 0 }, gesucht: ["kraft"] },
      "Die technische Stromrichtung ist die Bewegungsrichtung positiver Ladungen.", "Daumen nach rechts, Zeigefinger nach oben: Der Mittelfinger zeigt aus der Zeichenebene heraus (⊙).", "Strom im Leiter"),
    df("Ein Elektron wird nach unten abgelenkt, das Magnetfeld zeigt nach links. Wähle die Bewegungsrichtung des Elektrons.", { gap: "dreifinger", ladung: "negativ", gegeben: { feld: 2, kraft: 1 }, gesucht: ["strom"] },
      "Suche erst die Bewegung für eine positive Ladung und kehre dann um.", "Für eine positive Ladung wäre die Bewegung aus der Zeichenebene heraus. Das Elektron bewegt sich entgegengesetzt: in die Zeichenebene hinein (⊗).", "Elektron"),
  ],
};

export const ZEICHNEN_SAMPLE_SPECS: SampleSpec[] = [
  KRAFT_BUCH, KRAFT_ADDIEREN, KRAFT_ZERLEGEN,
  ZEIGER_DREHEN, ZEIGER_KETTE,
  FELD_BILD, FELD_RICHTUNG, FELD_KOMPASS,
  DREIFINGER,
];
