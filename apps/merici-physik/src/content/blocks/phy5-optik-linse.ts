// Physik 5, Kapitel 3 Optik, offene Blöcke zu Linsen (3.7), Auge und Fotoapparat (3.8) und Farben (3.9):
// optik-linse-brennpunkt, optik-linse-konstruktion, optik-linse-alltag, optik-auge-abbildung, optik-auge-foto, optik-auge-scharf,
// optik-weisses-licht, optik-versuch-planen. Rein qualitativ.
import type { BlockDef, Content, Level, OptikbildContent, Punkt2, Rng, StrahlFehler, StrahlGap, StrahlSzene } from "../types";
import { bisRand, faecher, linsenAufgabe, richtung, type Hauptstrahl } from "../physik/strahlen";
import { tabelle } from "../physik/formatkit";
import { aufgabe, block, koerbe, optikbankGap, vorhersageSchritte, werHatRecht, zuordnen, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { fairerVersuch, fragen, frageSchritt, flipP, luecken, ordnenGemischt, pick, sample, satzAus, shuffled, step, strahlBild, strahlGap, wahl, type Frage, type Teil } from "./phy5-optik-kit";

const optikbild = (c: Omit<OptikbildContent, "t">): Content => ({ t: "optikbild", ...c });

// ---------------------------------------------------------------------------
// optik-linse-brennpunkt

const BRENN_FRAGEN: Frage[] = [
  { frage: "Du hältst eine Sammellinse in die Sonne und suchst auf dem Papier den kleinsten, hellsten Fleck. Wie weit ist das Papier dann von der Linse entfernt?", richtig: "so weit wie die Brennweite", falsch: [{ text: "so weit wie der Durchmesser der Linse", grund: "Die Brennweite hat nichts mit dem Durchmesser zu tun. Sie ist der Abstand zwischen Linse und Brennpunkt." }, { text: "ganz dicht an der Linse", grund: "Dicht an der Linse ist das Licht noch nicht zu einem kleinen Fleck gebündelt." }], hint: "Der helle Fleck liegt im Brennpunkt." },
  { frage: "Linse A bündelt das Sonnenlicht schon nahe hinter der Linse zu einem Punkt. Bei Linse B liegt der Punkt weit dahinter. Welche Linse hat die größere Brennweite?", richtig: "Linse B", falsch: [{ text: "Linse A", grund: "Bei welcher Linse liegt der Brennpunkt weiter hinter der Linse? Was sagt das über die Brennweite?" }, { text: "beide gleich", grund: "Die Brennpunkte liegen unterschiedlich weit hinter den Linsen. Vergleiche die Abstände." }], hint: "Die Brennweite ist der Abstand zwischen Linse und Brennpunkt.", erkl: "Linse B hat die größere Brennweite. Ihr Brennpunkt liegt weiter hinter der Linse." },
  { frage: "Warum wird das Papier im hellen Fleck heiß?", richtig: "Das Licht der Linse sammelt sich auf einem Punkt.", falsch: [{ text: "Die Linse erzeugt selbst Wärme und gibt sie ab.", grund: "Die Linse gibt keine Wärme ab. Überlege, was sie mit dem Licht macht." }, { text: "Das Papier wird von innen heiß und wärmer.", grund: "Das Papier wird dort heiß, wo etwas auf es trifft. Was trifft dort auf das Papier?" }], hint: "Was geschieht mit dem Licht, das auf die ganze Linse fällt?" },
  { frage: "Warum läuft das Licht der Sonne fast parallel auf die Linse zu?", richtig: "Die Sonne ist sehr weit weg.", falsch: [{ text: "Das Licht der Sonne wird auf dem Weg zur Erde gebündelt.", grund: "Unterwegs wird das Licht nicht gebündelt. Wie weit ist die Sonne entfernt?" }, { text: "Die Linse macht das Licht parallel.", grund: "Die Strahlen sind schon parallel, bevor sie die Linse treffen." }], hint: "Woher kommt das Licht der Sonne: aus der Nähe oder aus weiter Ferne?" },
  { frage: "Wo liegt der Brennpunkt einer Sammellinse?", richtig: "hinter der Linse auf der Achse", falsch: [{ text: "genau auf der Linse", grund: "Auf der Linse laufen die Strahlen noch nebeneinander her. Wo treffen sie sich?" }, { text: "auf der Seite der Lichtquelle, weit vor der Linse", grund: "Das Licht läuft von der Lichtquelle zur Linse hin und dahinter weiter. Auf welcher Seite sammelt es sich?" }], hint: "Wohin lenkt die Linse paralleles Licht?", erkl: "Der Brennpunkt liegt hinter der Linse auf der Achse, dort, wo sich paralleles Licht trifft." },
  { frage: "Eine Sammellinse mit kurzer Brennweite ist …", richtig: "stärker gewölbt", falsch: [{ text: "flacher", grund: "Eine flache Linse lenkt das Licht nur wenig ab. Wo liegt dann der Brennpunkt?" }, { text: "immer größer", grund: "Die Größe der Linse sagt nichts über die Brennweite. Wichtig ist, wie stark sie das Licht ablenkt." }], hint: "Eine Linse, die das Licht stark ablenkt, bündelt es schon nahe hinter sich." },
  { frage: "Warum solltest du nie mit einer Linse in die Sonne schauen?", richtig: "Das gebündelte Licht kann dein Auge verletzen.", falsch: [{ text: "Die Linse wird zu heiß zum Anfassen.", grund: "Wird das Glas der Linse in der Sonne wirklich heiß? Wo treffen sich die Strahlen?" }, { text: "Die Linse wird vom Sonnenlicht sofort zerstört.", grund: "Glas hält das Sonnenlicht aus. Was passiert, wenn das gebündelte Licht auf etwas Empfindliches trifft?" }], hint: "Denke an den heißen Fleck auf dem Papier." },
  { frage: "Du misst den Abstand zwischen einer Sammellinse und dem kleinsten, hellsten Fleck auf dem Papier. Was hast du gemessen?", richtig: "die Brennweite", falsch: [{ text: "den Durchmesser der Linse", grund: "Der Durchmesser ist die Breite der Linse, nicht der Abstand zum Fleck." }, { text: "die Wölbung der Linse", grund: "Die Wölbung misst du nicht mit einem Abstand zum Papier." }], hint: "Wie heißt der Abstand zwischen Linse und Brennpunkt?" },
  { frage: "Du hältst das Papier weiter weg von der Linse. Der helle Fleck wird größer und weniger hell. Was ist passiert?", richtig: "Das Papier steht nicht mehr im Brennpunkt.", falsch: [{ text: "Die Sonne scheint jetzt nicht mehr so stark wie vorher.", grund: "Die Sonne hat sich in dieser kurzen Zeit nicht verändert. Was hast du verändert?" }, { text: "Die Linse hat sich beim Verschieben ein wenig verformt.", grund: "Die Linse aus Glas bleibt, wie sie ist. Was hast du verschoben?" }], hint: "Wo lag das Papier beim kleinsten Fleck, und wo hältst du es jetzt?" },
  { frage: "Eine Sammellinse hat eine lange Brennweite. Wo bündelt sie das Sonnenlicht?", richtig: "weit hinter der Linse", falsch: [{ text: "ganz dicht hinter der Linse", grund: "Die Brennweite ist der Abstand zwischen Linse und Brennpunkt. Ist er hier kurz oder lang?" }, { text: "auf der Sonnenseite vor der Linse", grund: "Das Licht läuft durch die Linse hindurch und sammelt sich dahinter." }], hint: "Ist die Brennweite ein Abstand oder eine Dicke?", erkl: "Bei einer langen Brennweite liegt der Brennpunkt weit hinter der Linse." },
];

function strahlenSammel(f: number, hs: number[], links: boolean, bisBrenn: number, extra: Partial<StrahlSzene> = {}): StrahlSzene {
  const fl = (p: Punkt2) => (links ? flipP(p, 18) : p);
  const F = fl([9 + f, 5]);
  return {
    breite: 18, hoehe: 10, snap: 0.5,
    linien: [{ von: [0.3, 5], bis: [17.7, 5], art: "achse" }],
    linse: { x: 9, y0: 5, hoehe: 8, art: "sammel" },
    strahlen: hs.map((h) => ({ pfad: [fl([0.8, 5 + h]), fl([9, 5 + h]), fl([9 + f * bisBrenn, 5 + h * (1 - bisBrenn)])] })),
    anker: [F],
    ...extra,
  };
}

function linseBrennpunkt(level: Level, rng: Rng): Gen {
  const f = pick(rng, [2.5, 3, 3.5, 4]);
  if (level === 1) {
    const links = rng() < 0.4;
    const hs = shuffled(rng, [-3, -2, -1, 1, 2, 3]).slice(0, 3);
    const Fb = links ? flipP([9 + f, 5], 18) : ([9 + f, 5] as Punkt2);
    const szene = strahlenSammel(f, hs, links, 0.75);
    const draw: StrahlGap = { gap: "strahlengang", ziele: [], punkte: [{ name: "Brennpunkt F", x: Fb[0], y: Fb[1] }], tolPunkt: 0.7, punktHinweis: "Der Brennpunkt liegt auf der Achse, dort, wo sich die Strahlen hinter der Linse treffen. Auf welcher Seite der Linse laufen sie zusammen?", loesung: { strahlen: hs.map((h) => ({ pfad: [links ? flipP([9, 5 + h], 18) : [9, 5 + h], Fb] as Punkt2[], farbe: 2 as const })) } };
    const z = step(`Paralleles Licht trifft von ${links ? "rechts" : "links"} auf eine Sammellinse. Die Strahlen laufen hinter der Linse zusammen. Tippe den Brennpunkt an: den Punkt auf der Achse, in dem sie sich treffen.`, [strahlGap(szene, draw)],
      "Verlängere die drei Strahlen in Gedanken, bis sie sich auf der Achse treffen.", "Paralleles Licht trifft sich hinter der Sammellinse im Brennpunkt auf der Achse.");
    return aufgabe(null, [z, ...fragen(rng, [BRENN_FRAGEN[5]!, BRENN_FRAGEN[7]!], 1)], `brenn 1 ${f} ${links} ${hs.join()}`);
  }
  if (level === 2) {
    const hs = shuffled(rng, [-3, -2, -1, 1, 2, 3]).slice(0, 2).sort((a, b) => b - a);
    const F: Punkt2 = [9 + f, 5], Fl: Punkt2 = [9 - f, 5];
    const w = (v: Punkt2) => richtung(v[0], v[1]);
    const ziele = hs.map((h, i) => ({ name: i === 0 ? "oberer Strahl hinter der Linse" : "unterer Strahl hinter der Linse", pfad: [[9, 5 + h] as Punkt2, bisRand([9, 5 + h], [F[0] - 9, -h], 18, 10, 1)], i }));
    const fehler: StrahlFehler[] = ziele.flatMap((_, i) => [
      { ziel: i, winkel: faecher(0, 4), message: "Dein Strahl läuft parallel zur Achse weiter. Wohin lenkt eine Sammellinse paralleles Licht?", tag: "nicht gebrochen" },
      { ziel: i, winkel: faecher(w([f, hs[i]!]), 8), message: "Dein Strahl läuft von der Achse weg. Eine Sammellinse bündelt das Licht: Der Strahl läuft zum Brennpunkt hin.", tag: "zerstreut" },
    ]);
    const szene: StrahlSzene = {
      breite: 18, hoehe: 10, snap: 0.5,
      linien: [{ von: [0.3, 5], bis: [17.7, 5], art: "achse" }],
      linse: { x: 9, y0: 5, hoehe: 8, art: "sammel" },
      strahlen: hs.map((h) => ({ pfad: [[0.8, 5 + h], [9, 5 + h]] })),
      punkte: [{ x: Fl[0], y: Fl[1], name: "F", art: "brennpunkt" }, { x: F[0], y: F[1], name: "F′", art: "brennpunkt" }],
      anker: [F, ...hs.map((h) => [9, 5 + h] as Punkt2)],
    };
    const draw: StrahlGap = { gap: "strahlengang", ziele: ziele.map((z) => ({ name: z.name, pfad: z.pfad })), fehler, tolWinkel: 7, regel: "Eine Sammellinse lenkt paralleles Licht zum Brennpunkt F′ hinter der Linse.", loesung: { strahlen: ziele.map((z) => ({ pfad: z.pfad, farbe: 2 as const })) } };
    const z = step("Zwei parallele Lichtstrahlen laufen auf die Sammellinse zu. Zeichne ihren Weg hinter der Linse bis zum Brennpunkt F′.", [strahlGap(szene, draw)],
      "Hinter der Sammellinse laufen die Strahlen auf den Brennpunkt F′ zu.", "Paralleles Licht läuft hinter der Sammellinse durch den Brennpunkt F′.");
    const f2 = fragen(rng, [0, 1, 9].map((i) => BRENN_FRAGEN[i]!), 1);
    return aufgabe(null, [z, ...f2], `brenn 2 ${f} ${hs.join()} ${f2[0]!.instruction}`);
  }
  const hs = [-2, -1, 1, 2];
  const szene = strahlenSammel(f, hs, false, 1, {
    linien: [{ von: [0.3, 5], bis: [17.7, 5], art: "achse" }, { von: [9 + f, 2.5], bis: [9 + f, 7.5], art: "schirm", name: "Papier" }],
    texte: [{ x: 3, y: 9.2, text: "Sonnenlicht →", ausrichtung: "middle" }],
  });
  const fs = sample(rng, [2, 3, 4, 6, 8].map((i) => BRENN_FRAGEN[i]!), 2);
  return aufgabe("Du hältst eine Sammellinse in die Sonne und fängst das Licht auf einem Papier auf.", fs.map((x) => frageSchritt(rng, x, x.frage.includes("parallel") ? [strahlBild(szene, "Sonnenlicht fällt auf eine Sammellinse.")] : [])), `brenn 3 ${f} ${fs.map((x) => x.frage).join()}`);
}

// ---------------------------------------------------------------------------
// optik-linse-konstruktion

const NAME: Record<Hauptstrahl, string> = { parallel: "Parallelstrahl", mitte: "Mittelpunktstrahl", brenn: "Brennpunktstrahl" };
const WIE: Record<Hauptstrahl, string> = {
  parallel: "Der Parallelstrahl läuft parallel zur Achse zur Linse und dahinter durch den Brennpunkt F′.",
  mitte: "Der Mittelpunktstrahl läuft ungebrochen durch die Mitte der Linse.",
  brenn: "Der Brennpunktstrahl läuft durch den Brennpunkt F zur Linse und dahinter parallel zur Achse.",
};
const KONSTRUKTION_SETS = [{ f: 2, g: 3 }, { f: 2, g: 3.5 }, { f: 2, g: 4 }, { f: 2, g: 5 }, { f: 2, g: 6 }, { f: 3, g: 5 }, { f: 3, g: 6 }, { f: 3, g: 7 }, { f: 3, g: 8 }];
const bildArt = (g: number, f: number) => (g > 2 * f ? "umgekehrt und verkleinert" : g === 2 * f ? "umgekehrt und gleich groß" : "umgekehrt und vergrößert");

function linseKonstruktion(level: Level, rng: Rng): Gen {
  const set = pick(rng, KONSTRUKTION_SETS), h = pick(rng, [1, 2]);
  if (level === 1) {
    const s = pick(rng, ["parallel", "mitte", "brenn"] as Hauptstrahl[]);
    const a = linsenAufgabe({ art: "sammel", ...set, h, strahlen: [s] });
    const z = step(`Zeichne den ${NAME[s]} von der Spitze des Pfeils G.`, [strahlGap(a.szene, a.draw)], `Wie läuft der ${NAME[s]} vor und hinter der Linse? ${WIE[s]}`, WIE[s]);
    return aufgabe("Ein Pfeil steht vor einer Sammellinse. F und F′ sind die Brennpunkte.", [z], `lkonstr 1 ${s} ${set.f} ${set.g} ${h}`);
  }
  const paare: Hauptstrahl[][] = [["parallel", "mitte"], ["parallel", "brenn"], ["mitte", "brenn"]];
  const paar = pick(rng, paare);
  const bildpunkt = level === 2;
  const a = linsenAufgabe({ art: "sammel", ...set, h, strahlen: paar, bildpunkt: true });
  const sch = paar.map((s) => NAME[s]).join(" und ");
  const z = step(`Zeichne den ${paar.map((s) => NAME[s]).join(" und den ")} von der Spitze des Pfeils. Tippe danach den Bildpunkt B an, in dem sich die beiden Strahlen hinter der Linse treffen.`, [strahlGap(a.szene, a.draw)],
    `${WIE[paar[0]!]} ${WIE[paar[1]!]}`, `Der Bildpunkt liegt dort, wo sich ${sch} schneiden.`);
  if (bildpunkt) return aufgabe("Ein Pfeil steht vor einer Sammellinse. F und F′ sind die Brennpunkte.", [z], `lkonstr 2 ${paar.join()} ${set.f} ${set.g} ${h}`);
  const eig = bildArt(set.g, set.f);
  const alle = ["umgekehrt und verkleinert", "umgekehrt und vergrößert", "umgekehrt und gleich groß", "aufrecht und vergrößert"];
  const frage = step("Wie ist das Bild, das du konstruiert hast?", [wahl(rng, eig, alle.filter((x) => x !== eig).map((x) => ({ text: x, grund: x.startsWith("aufrecht") ? "Ein Bild, das auf dem Schirm entsteht, steht auf dem Kopf." : "Vergleiche die Größe des Bildpfeils B mit dem Gegenstandspfeil G und beachte, wohin die Spitze zeigt." })))],
    "Vergleiche den Bildpfeil mit dem Gegenstandspfeil: Wie groß ist er, und wohin zeigt die Spitze?",
    `Der Pfeil steht ${set.g > 2 * set.f ? "mehr als doppelt so weit" : set.g === 2 * set.f ? "genau doppelt so weit" : "weniger als doppelt so weit"} von der Linse entfernt wie der Brennpunkt F. Das Bild ist ${eig}.`);
  const naeher = step("Du schiebst den Pfeil weiter von der Linse weg. Das Bild auf dem Schirm wird …", [wahl(rng, "kleiner", [{ text: "größer", grund: "Zeichne den Pfeil in Gedanken weiter links. Wie flach laufen dann die Strahlen von der Spitze zur Linse?" }, { text: "gleich groß", grund: "Der Pfeil steht an einer anderen Stelle, die Strahlen laufen anders. Das Bild bleibt nicht gleich." }])],
    "Je weiter der Pfeil entfernt ist, desto flacher laufen die Strahlen von der Spitze zur Linse. Wo treffen sie sich dann?", "Je weiter der Gegenstand von der Linse entfernt ist, desto kleiner ist sein Bild.");
  return aufgabe("Ein Pfeil steht vor einer Sammellinse. F und F′ sind die Brennpunkte.", [z, frage, naeher], `lkonstr 3 ${paar.join()} ${set.f} ${set.g} ${h}`);
}

// ---------------------------------------------------------------------------
// optik-linse-alltag

const ALLTAG_ZU: { links: string; rechts: string }[] = [
  { links: "Lupe", rechts: "vergrößert kleine Dinge" },
  { links: "Fotoapparat", rechts: "macht ein scharfes Bild auf einem Sensor" },
  { links: "Beamer", rechts: "wirft ein großes Bild auf die Leinwand" },
  { links: "Brennglas", rechts: "bündelt Sonnenlicht in einem Punkt" },
  { links: "Türspion", rechts: "macht das Bild klein, damit man viel vom Flur sieht" },
];
const SAMMEL = 0, ZERSTREU = 1;
const ALLTAG_KARTEN: KorbKarte[] = [
  { text: "Lupe", korb: SAMMEL }, { text: "Brennglas", korb: SAMMEL }, { text: "Fotoapparat", korb: SAMMEL }, { text: "Beamer", korb: SAMMEL },
  { text: "Türspion", korb: ZERSTREU }, { text: "Brille bei Kurzsichtigkeit", korb: ZERSTREU },
];
const ALLTAG_FRAGEN: Frage[] = [
  { frage: "Du willst eine Ameise genau ansehen und nimmst eine Lupe. Welche Linse steckt in ihr?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Eine Zerstreuungslinse macht die Dinge kleiner. Was soll eine Lupe tun?" }, { text: "einen ebenen Spiegel", grund: "Ein ebener Spiegel zeigt die Dinge in gleicher Größe." }], hint: "Was soll eine Lupe mit kleinen Dingen machen?" },
  { frage: "Welche Linse steckt im Türspion?", richtig: "eine Zerstreuungslinse", falsch: [{ text: "eine Sammellinse", grund: "Mit einer Sammellinse sähe man nicht so viel vom Flur. Wie groß erscheinen die Dinge im Türspion?" }, { text: "ein Prisma", grund: "Ein Prisma ist keine Linse. Es zerlegt Licht in Farben." }], hint: "Das Bild ist verkleinert, man sieht viel vom Flur." },
  { frage: "Eine Brille für Kurzsichtige enthält …", richtig: "Zerstreuungslinsen", falsch: [{ text: "Sammellinsen", grund: "Eine Sammellinse bündelt das Licht. Soll die Brille für Kurzsichtige das Licht noch stärker bündeln?" }, { text: "ebene Glasscheiben", grund: "Eine ebene Scheibe ändert den Weg des Lichts nicht. Dann würde die Brille nicht helfen." }], hint: "Die Brille soll das Licht nicht noch stärker bündeln." },
  { frage: "Du willst auf einem Blatt Papier das Bild eines Baumes vor dem Fenster erzeugen. Welche Linse brauchst du?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Eine Zerstreuungslinse lenkt das Licht auseinander. Auf dem Papier entsteht damit kein Bild." }, { text: "eine Glasscheibe ohne Wölbung", grund: "Eine ebene Scheibe ändert den Weg des Lichts nicht. Es entsteht kein Bild." }], hint: "Welche Linse sammelt das Licht zu einem Bild?" },
  { frage: "Das Objektiv eines Fotoapparats enthält …", richtig: "Sammellinsen", falsch: [{ text: "nur Zerstreuungslinsen", grund: "Mit einer Zerstreuungslinse entsteht kein Bild auf dem Sensor." }, { text: "nur Spiegel", grund: "Spiegel allein erzeugen auf dem Sensor kein scharfes Bild der Umgebung." }], hint: "Es muss ein Bild auf dem Sensor erzeugen." },
  { frage: "Welche Linse macht aus dem Licht der Sonne einen kleinen, sehr hellen Fleck?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Eine Zerstreuungslinse verteilt das Licht auf eine größere Fläche. Wird es dabei heller?" }, { text: "eine ebene Glasscheibe", grund: "Durch eine ebene Scheibe läuft das Licht geradeaus weiter. Es entsteht kein kleiner Fleck." }], hint: "Welche Linse bündelt das Licht?" },
  { frage: "Der Beamer macht aus dem kleinen Bild im Gerät ein großes Bild an der Wand. Welche Linse steckt in ihm?", richtig: "eine Sammellinse", falsch: [{ text: "eine Zerstreuungslinse", grund: "Mit einer Zerstreuungslinse entsteht auf der Leinwand kein Bild. Wohin laufen die Strahlen dahinter?" }, { text: "ein Prisma", grund: "Ein Prisma zerlegt Licht in Farben. Ein Bild erzeugt es nicht." }], hint: "Welche Linse erzeugt ein Bild auf einem Schirm?" },
  { frage: "Welche Linse ist in der Mitte dünner als am Rand?", richtig: "eine Zerstreuungslinse", falsch: [{ text: "eine Sammellinse", grund: "Eine Sammellinse ist andersherum geformt. Wo ist sie am dicksten?" }, { text: "keine, alle Linsen sind überall gleich dick", grund: "Dann wäre es eine ebene Scheibe. Linsen sind gewölbt." }], hint: "Denke an den Querschnitt der beiden Linsenarten." },
];
const BEGRUENDUNG: { frage: string; richtig: string; falsch: ({ text: string; grund: string } | string)[]; hint: string }[] = [
  { frage: "Warum siehst du durch eine Lupe ein aufrechtes, vergrößertes Bild?", richtig: "Der Gegenstand steht ganz nah an der Lupe.", falsch: [{ text: "Der Gegenstand steht weit weg von der Lupe.", grund: "Dann würde das Bild auf dem Kopf stehen. Wie nah muss der Gegenstand sein?" }, { text: "Die Lupe dreht das Bild zweimal herum.", grund: "Eine Lupe dreht nichts herum. Was musst du beim Benutzen einer Lupe mit dem Gegenstand machen?" }], hint: "Wo muss der Gegenstand bei der Lupe stehen?" },
  { frage: "Warum steht das Bild im Fotoapparat auf dem Kopf?", richtig: "Die Linse macht aus dem fernen Gegenstand ein umgekehrtes Bild.", falsch: [{ text: "Der Sensor ist verkehrt herum eingebaut, das Bild steht deshalb auf dem Kopf.", grund: "Der Sensor fängt das Bild nur auf. Überlege, was die Linse mit dem Licht macht." }, { text: "Die Blende dreht das Bild herum, wenn sie sich schließt.", grund: "Die Blende regelt nur, wie viel Licht durchkommt. Das Bild dreht sie nicht." }], hint: "Denke an das Bild der Sammellinse auf dem Schirm." },
  { frage: "Warum wird das Bild im Beamer so groß?", richtig: "Das kleine Bild steht nah an der Linse, die macht daraus ein großes.", falsch: [{ text: "Das kleine Bild steht weit weg von der Linse, dort wird es größer.", grund: "Je weiter ein Gegenstand von der Linse entfernt ist, desto kleiner wird sein Bild. Wie müsste das kleine Bild im Beamer stehen?" }, { text: "Der Beamer vergrößert das Bild nur durch helleres Licht.", grund: "Mehr Licht macht ein Bild heller, aber nicht größer. Was macht die Linse?" }], hint: "Was macht eine Sammellinse mit einem kleinen Gegenstand? Denke an die Lupe." },
  { frage: "Warum sehen Dinge durch einen Türspion klein aus?", richtig: "Eine Zerstreuungslinse macht das Bild klein und aufrecht.", falsch: [{ text: "Eine Sammellinse macht von nahen Dingen immer ein kleines Bild.", grund: "Wie sieht ein Ding durch die Lupe aus? Macht eine Sammellinse also immer kleine Bilder?" }, { text: "Im Türspion sitzt ein kleiner Spiegel, der das Bild verkleinert.", grund: "Im Türspion steckt kein Spiegel. Welche Linse lenkt das Licht auseinander?" }], hint: "Denke an den Blick durch den Türspion: Man sieht viel vom Flur." },
  { frage: "Warum kannst du mit einem Brennglas ein Blatt Papier zum Rauchen bringen?", richtig: "Die Linse bündelt das Sonnenlicht in einem kleinen Fleck.", falsch: [{ text: "Das Brennglas macht das Sonnenlicht heller, bevor es das Papier trifft.", grund: "Die Linse erzeugt kein zusätzliches Licht. Was macht sie mit dem Licht, das auf sie fällt?" }, { text: "Das Glas wird heiß und zündet das Papier an.", grund: "Das Glas selbst bleibt kühl. Was passiert mit dem Licht im Brennpunkt?" }], hint: "Wohin läuft das Sonnenlicht hinter der Sammellinse?" },
  { frage: "Warum ist das Bild auf dem Sensor eines Fotoapparats viel kleiner als der Baum davor?", richtig: "Der Baum steht weit weg von der Linse, darum ist sein Bild klein.", falsch: [{ text: "Der Sensor ist kleiner als der Baum und schneidet das Bild ab.", grund: "Das ganze Bild liegt auf dem Sensor, es wird nicht abgeschnitten. Wie groß ist das Bild eines fernen Gegenstands?" }, { text: "Die Blende macht das Bild kleiner.", grund: "Die Blende regelt nur, wie viel Licht hineinkommt. Was bestimmt bei einer Sammellinse die Größe des Bildes?" }], hint: "Wie ändert sich das Bild einer Sammellinse, wenn der Gegenstand weiter wegrückt?" },
  { frage: "Warum muss man beim Beamer die Linse verschieben, wenn die Leinwand weiter weg steht?", richtig: "Das scharfe Bild entsteht dann an einer anderen Stelle.", falsch: [{ text: "Die Linse wird bei größerem Abstand schwächer.", grund: "Die Wölbung der Linse bleibt gleich. Was ändert sich, wenn die Leinwand weiter weg steht?" }, { text: "Sonst kommt zu wenig Licht an der Leinwand an.", grund: "Zu wenig Licht macht ein Bild dunkel, aber nicht unscharf. Wo muss das Bild liegen, damit es scharf ist?" }], hint: "Denke an die Optikbank: Wo musste der Schirm stehen, wenn der Gegenstand näher kam?" },
  { frage: "Warum entsteht mit einer Zerstreuungslinse kein Bild auf einem Schirm?", richtig: "Sie lenkt das Licht auseinander, es läuft nirgends zusammen.", falsch: [{ text: "Sie lässt kein Licht hindurch.", grund: "Eine Zerstreuungslinse ist durchsichtig, das Licht läuft hindurch. Wohin laufen die Strahlen dahinter?" }, { text: "Sie braucht dafür mehr Licht als eine Sammellinse.", grund: "Mehr Licht macht ein Bild nur heller. Wohin laufen die Strahlen hinter einer Zerstreuungslinse?" }], hint: "Wohin laufen die Strahlen hinter einer Zerstreuungslinse?" },
];

function linseAlltag(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const p = sample(rng, ALLTAG_ZU, 3);
    const z = step("Welche Anwendung gehört zu welcher Aufgabe?", [zuordnen(rng, p)], "Überlege, ob das Bild größer oder kleiner wird.", p.map((x) => `${x.links}: ${x.rechts}`).join("\n"));
    const kk = koerbe(rng, ["Sammellinse", "Zerstreuungslinse"], ALLTAG_KARTEN, 5);
    const korbErkl = ["Sammellinse", "Zerstreuungslinse"].map((n, i) => `${n}: ${kk.left.filter((_, j) => kk.answer[j] === i).join(", ")}.`).join("\n");
    const k = step("Sortiere: Welche Linse steckt darin?", [kk], "Sammellinsen sind in der Mitte dick, Zerstreuungslinsen in der Mitte dünn.", korbErkl);
    return aufgabe(null, [z, k], `lalltag 1 ${p.map((x) => x.links).join()}`);
  }
  if (level === 2) { const fa = fragen(rng, ALLTAG_FRAGEN, 2); return aufgabe(null, fa, `lalltag 2 ${fa.map((x) => x.instruction).join()}`); }
  const b = sample(rng, BEGRUENDUNG, 2);
  return aufgabe(null, b.map((x) => step(x.frage, [wahl(rng, x.richtig, x.falsch)], x.hint, x.richtig)), `lalltag 3 ${b.map((x) => x.frage).join()}`);
}

// ---------------------------------------------------------------------------
// optik-auge-abbildung

const AUGE_BILD: Frage[] = [
  { frage: "Wie ist das Bild auf der Netzhaut?", richtig: "umgekehrt und verkleinert", falsch: [{ text: "aufrecht und vergrößert", grund: "Wie sieht das Bild einer Sammellinse auf dem Schirm aus, wenn der Gegenstand weit entfernt ist?" }, { text: "aufrecht und gleich groß", grund: "Ein ferner Baum passt nicht in voller Größe auf die Netzhaut. Wie steht außerdem das Bild?" }], hint: "Wie wirkt das Auge, und wie weit ist der Gegenstand meist entfernt?" },
  { frage: "Wo entsteht im Auge das Bild?", richtig: "auf der Netzhaut", falsch: [{ text: "auf der Hornhaut", grund: "Die Hornhaut lässt das Licht nur hinein. Wo sitzen die Sinneszellen?" }, { text: "in der Pupille", grund: "Die Pupille ist nur ein Loch. Auf ihr kann kein Bild entstehen." }], hint: "Wo sitzen die Sinneszellen?" },
  { frage: "Welches Teil des Auges ist wie der Schirm, auf dem das Bild entsteht?", richtig: "die Netzhaut", falsch: [{ text: "die Iris, der farbige Ring", grund: "Die Iris ist der farbige Ring. Sie macht die Pupille größer oder kleiner." }, { text: "die Hornhaut vorn im Auge", grund: "Die Hornhaut ist die durchsichtige Schicht vorn. Sie lässt das Licht hinein." }], hint: "Wo sitzen die Sinneszellen, die das Licht auffangen?" },
  { frage: "Was gelangt von der Netzhaut zum Gehirn?", richtig: "Signale der Sinneszellen", falsch: [{ text: "das Bild selbst, wie auf einem Foto", grund: "Bleibt das Bild auf der Netzhaut? Was leiten Nerven weiter?" }, { text: "Licht, das durch den Sehnerv fließt", grund: "Im Sehnerv fließt kein Licht. Was leiten Nerven weiter?" }], hint: "Was leitet der Sehnerv weiter?" },
  { frage: "Jemand sagt: Das Bild auf der Netzhaut gibt es gar nicht wirklich, das ist nur Einbildung. Stimmt das?", richtig: "Nein, auf der Netzhaut liegt ein echtes Bild.", falsch: [{ text: "Ja, das Bild entsteht erst im Gehirn.", grund: "Wo läuft das Licht aus der Augenlinse zusammen? Was liegt dort?" }, { text: "Ja, im Auge gibt es nur Licht, aber kein Bild.", grund: "Kann eine Sammellinse auf einem Schirm ein Bild erzeugen? Was macht die Augenlinse?" }], hint: "Denke an das Bild einer Sammellinse auf einem Schirm." },
  { frage: "Welchen Weg nimmt das Licht im Auge, bevor auf der Netzhaut ein Bild entsteht?", richtig: "Hornhaut, Pupille, Augenlinse", falsch: [{ text: "Netzhaut, Hornhaut, Augenlinse", grund: "Die Netzhaut ist die letzte Station. Dort entsteht erst das Bild." }, { text: "Sehnerv, Pupille, Augenlinse", grund: "Der Sehnerv liegt hinter der Netzhaut. Er leitet Signale weiter und lässt kein Licht durch." }], hint: "Wo tritt das Licht vorn ins Auge ein, und wo entsteht das Bild am Ende?" },
  { frage: "Welches Teil des Auges bündelt das Licht so, dass auf der Netzhaut ein Bild entsteht?", richtig: "die Augenlinse", falsch: [{ text: "die Iris, der farbige Ring", grund: "Die Iris ist der farbige Ring. Sie macht die Pupille größer oder kleiner." }, { text: "der Sehnerv hinter dem Auge", grund: "Der Sehnerv leitet Signale zum Gehirn. Er lenkt kein Licht." }], hint: "Welches Teil des Auges ist wie die Sammellinse an der Optikbank?" },
];
/** zusätzliche Fragen für Stufe 1 (mit Bild vom Auge) */
const AUGE_S1: Frage[] = [
  { frage: "Welches Teil des Auges ist durchsichtig und liegt ganz vorn?", richtig: "die Hornhaut", falsch: [{ text: "die Netzhaut", grund: "Die Netzhaut liegt ganz hinten im Auge. Dort entsteht das Bild." }, { text: "der Sehnerv", grund: "Der Sehnerv führt vom Auge weg zum Gehirn. Er liegt hinten." }], hint: "Welches Teil lässt das Licht zuerst ins Auge?" },
  { frage: "Welches Teil macht die Pupille größer oder kleiner?", richtig: "die Iris, der farbige Ring", falsch: [{ text: "die Hornhaut", grund: "Die Hornhaut ist die durchsichtige Schicht vorn. Sie ändert die Pupille nicht." }, { text: "der Sehnerv", grund: "Der Sehnerv leitet Signale zum Gehirn. Mit der Größe der Pupille hat er nichts zu tun." }], hint: "Welches Teil umgibt die Pupille wie ein Ring?" },
  { frage: "Was sitzt in der Netzhaut und reagiert auf Licht?", richtig: "die Sinneszellen", falsch: [{ text: "kleine Linsen", grund: "In der Netzhaut sitzen keine Linsen. Die Augenlinse liegt weiter vorn." }, { text: "die Tränen", grund: "Tränen halten das Auge feucht. Sie melden dem Gehirn kein Licht." }], hint: "Was fängt das Licht auf der Netzhaut auf?" },
  { frage: "Was liegt im Auge direkt hinter der Pupille?", richtig: "die Augenlinse", falsch: [{ text: "die Netzhaut", grund: "Die Netzhaut liegt ganz hinten im Auge." }, { text: "die Hornhaut", grund: "Die Hornhaut liegt vor der Pupille, nicht dahinter." }], hint: "Welches Teil bündelt das Licht, nachdem es durch die Pupille gelaufen ist?" },
];
const AUGE_RECHT: RechtFall[] = [
  { thema: "Bild im Auge", richtig: "Im Auge steht das Bild auf dem Kopf, aber das Gehirn deutet die Signale so, dass wir die Welt aufrecht sehen.", falsch: "Wir sehen die Welt eigentlich auf dem Kopf, wir haben uns nur daran gewöhnt.", grund: "Das Gehirn verarbeitet die Signale aus dem Auge.", falscheGruende: [{ text: "Das Auge dreht das Bild noch einmal um, bevor es zum Gehirn läuft.", grund: "Im Auge steht das Bild auf dem Kopf. Ein zweites Umdrehen im Auge gibt es nicht." }, { text: "Die Hornhaut dreht das Licht noch einmal um, sodass wir aufrecht sehen.", grund: "Die Hornhaut lässt das Licht nur hinein. Umgedreht wird das Bild von der Linse." }], irrtum: "Was gelangt vom Auge zum Gehirn: das Bild selbst oder Signale? Überlege, was das Gehirn daraus macht." },
  { thema: "Bildgröße im Auge", richtig: "Ein Baum nah vor dir hat im Auge ein größeres Bild als derselbe Baum weit weg.", falsch: "Ein Baum nah vor dir und derselbe Baum weit weg haben im Auge ein gleich großes Bild.", grund: "Wie bei der Sammellinse: Je weiter der Gegenstand entfernt ist, desto kleiner ist sein Bild.", falscheGruende: [{ text: "Das Bild im Auge wird größer, je weiter der Baum entfernt ist.", grund: "Wie verändert sich das Bild einer Sammellinse, wenn der Gegenstand weiter von der Linse wegrückt?" }, { text: "Das Auge macht von jedem Gegenstand ein gleich großes Bild.", grund: "Ein Auge mit Linse macht nicht jedes Bild gleich groß. Wovon hängt die Größe des Bildes ab?" }], irrtum: "Denke an den Pfeil vor der Sammellinse: Was passiert mit seinem Bild, wenn er näher an die Linse rückt?" },
  { thema: "Gegenstände im Auge", richtig: "Das Bild eines Baumes im Auge ist viel kleiner als der Baum.", falsch: "Das Bild eines Baumes im Auge ist so groß wie der Baum.", grund: "Der Baum ist weit weg, darum ist sein Bild klein.", falscheGruende: [{ text: "Das Auge kann Bilder nur in voller Größe aufnehmen.", grund: "Eine Sammellinse macht von fernen Dingen kleine Bilder. Das Auge ist keine Ausnahme." }, { text: "Der Baum wird kleiner, sobald er ins Auge fällt.", grund: "Schrumpft ein Baum, wenn du ihn ansiehst? Denke an die Größe der Dinge vor der Sammellinse." }], irrtum: "Passt ein ganzer Baum in voller Größe in dein Auge? Denke an die Größe des Auges." },
];

function augeAbbildung(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const bild = optikbild({ motiv: "auge" });
    const fa = fragen(rng, [...[0, 1, 3].map((i) => AUGE_BILD[i]!), ...AUGE_S1], 2, [bild]);
    return aufgabe("So sieht ein Auge von der Seite aus.", fa, `auge-abb 1 ${fa.map((x) => x.instruction).join()}`);
  }
  if (level === 2) {
    const g = pick(rng, [6, 7, 8]), h = pick(rng, [1, 2]), b = pick(rng, [4.5, 5, 5.5]);
    const f = Number(((g * b) / (g + b)).toPrecision(4));
    const a = linsenAufgabe({ art: "sammel", g, f, h, strahlen: ["mitte", "parallel"], bildpunkt: true });
    a.szene.linien = [...(a.szene.linien ?? []), { von: [9 + b, 2], bis: [9 + b, 8], art: "schirm", name: "Netzhaut" }];
    a.szene.texte = [{ x: 9, y: 9.4, text: "Augenlinse", ausrichtung: "middle" }];
    const z = step("Das Auge wirkt wie eine Sammellinse. Zeichne den Mittelpunktstrahl und den Parallelstrahl von der Spitze des Pfeils G und tippe den Bildpunkt B an.", [strahlGap(a.szene, a.draw)],
      "Der Mittelpunktstrahl läuft geradeaus durch die Mitte der Linse. Der Parallelstrahl läuft hinter der Linse durch den Brennpunkt F′.", "Beide Strahlen treffen sich auf der Netzhaut unterhalb der Achse. Das Bild steht auf dem Kopf.");
    const fa = fragen(rng, [AUGE_BILD[4]!, AUGE_BILD[5]!], 1);
    return aufgabe("Ein Pfeil steht vor dem Auge.", [z, ...fa], `auge-abb 2 ${g} ${h} ${b} ${fa[0]!.instruction}`);
  }
  const fall = pick(rng, AUGE_RECHT);
  return aufgabe(null, [...werHatRecht(rng, fall), ...fragen(rng, [AUGE_BILD[2]!, AUGE_BILD[6]!], 1)], `auge-abb 3 ${fall.thema}`);
}

// ---------------------------------------------------------------------------
// optik-auge-foto

const FOTO_S1: Frage[] = [
  { frage: "Welches Teil gibt es nur im Auge und nicht in der Kamera?", richtig: "der Sehnerv", falsch: [{ text: "die Linse, die das Licht bündelt", grund: "Eine Linse hat auch die Kamera: das Objektiv." }, { text: "die Blende, die das Licht regelt", grund: "Eine Blende hat auch die Kamera. Im Auge ist es die Pupille mit der Iris." }], hint: "Wohin leitet das Auge weiter, was es aufgefangen hat?" },
  { frage: "Was haben Auge und Kamera gemeinsam?", richtig: "Beide erzeugen mit einer Linse ein Bild.", falsch: [{ text: "Beide haben eine feste Linse aus Glas, die sich nie verformt.", grund: "Die Linse im Auge ist weich und kann ihre Form ändern." }, { text: "Beide schicken das Bild über einen Nerv zum Gehirn.", grund: "Eine Kamera hat weder Nerv noch Gehirn." }], hint: "Denke an die Teile A, B und C, die du zugeordnet hast." },
  { frage: "Was passiert mit dem Bild, nachdem es auf der Netzhaut oder auf dem Sensor entstanden ist?", richtig: "Das Auge meldet es dem Gehirn, die Kamera speichert es.", falsch: [{ text: "Beide speichern das Bild für immer ab, so wie ein Foto im Album.", grund: "Das Auge speichert kein Foto. Was leitet der Sehnerv weiter?" }, { text: "Beide melden die Signale an das Gehirn, auch die Kamera.", grund: "Eine Kamera hat kein Gehirn. Was macht sie mit dem Bild?" }], hint: "Denke an den Sehnerv. Was hat die Kamera statt eines Sehnervs?" },
  { frage: "Wozu hat eine Kamera eine Blende?", richtig: "Sie regelt, wie viel Licht hineinkommt.", falsch: [{ text: "Sie macht das Bild größer.", grund: "Die Größe des Bildes ändert die Blende nicht. Sie ist nur eine Öffnung." }, { text: "Sie dreht das Bild richtig herum.", grund: "Umgedreht wird das Bild nicht von der Blende. Was macht im Auge die Pupille?" }], hint: "Was macht im Auge die Pupille mit der Iris?" },
  { frage: "Welches Teil des Auges ist ein Loch, das größer und kleiner werden kann?", richtig: "die Pupille", falsch: [{ text: "die Netzhaut", grund: "Die Netzhaut ist kein Loch. Auf ihr entsteht das Bild." }, { text: "die Augenlinse", grund: "Die Augenlinse ist ein durchsichtiger Körper und kein Loch. Sie bündelt das Licht." }], hint: "Welches Teil des Auges entspricht der Blende der Kamera?" },
  { frage: "Welche Aussage über Auge und Kamera stimmt?", richtig: "Bei beiden kann man die Öffnung für das Licht verändern.", falsch: [{ text: "Nur die Kamera hat eine Öffnung für das Licht.", grund: "Auch das Auge hat eine Öffnung, durch die Licht hineinfällt. Wie heißt sie?" }, { text: "Bei beiden ist die Öffnung immer gleich groß.", grund: "Wie verändert sich deine Pupille, wenn du ins Dunkle kommst?" }], hint: "Denke an Pupille und Blende." },
  { frage: "Im dunklen Raum soll mehr Licht in die Kamera kommen. Was stellt der Fotograf ein?", richtig: "Er macht die Blende größer.", falsch: [{ text: "Er dreht das Objektiv um.", grund: "Ein umgedrehtes Objektiv ändert nichts daran, wie viel Licht hineinkommt." }, { text: "Er schiebt den Sensor weiter nach hinten.", grund: "Der Sensor fängt das Bild auf. Wie viel Licht ins Innere kommt, regelt er nicht." }], hint: "Was macht dein Auge im Dunkeln?" },
];
const FOTO_S2: Frage[] = [
  { frage: "Wie stellt eine Kamera auf einen nahen Gegenstand scharf?", richtig: "Sie verschiebt das Objektiv.", falsch: [{ text: "Sie macht die Blende größer.", grund: "Die Blende regelt nur, wie viel Licht hineinkommt. Das Bild wird dadurch nicht schärfer." }, { text: "Sie dreht den Sensor um.", grund: "Ein umgedrehter Sensor ändert nichts daran, wo das scharfe Bild liegt." }], hint: "Was musstest du an der Optikbank verändern, damit das Bild wieder scharf wurde?" },
  { frage: "Die Kerze rückt näher an die Linse. Wohin musst du den Schirm schieben, damit das Bild wieder scharf wird?", richtig: "weiter von der Linse weg", falsch: [{ text: "näher an die Linse heran", grund: "Probiere es an der Optikbank aus: Wo liegt das scharfe Bild, wenn die Kerze näher kommt?" }, { text: "gar nicht, das Bild bleibt scharf", grund: "Das Bild wird unscharf, wenn der Gegenstand wandert. Wo liegt das scharfe Bild dann?" }], hint: "Denke an den Versuch: Wo stand der Schirm bei einem fernen, wo bei einem nahen Gegenstand?" },
];
const FOTO_S3: Frage[] = [
  { frage: "Was unterscheidet Auge und Kamera beim Scharfstellen?", richtig: "Die Kamera verschiebt das Objektiv, das Auge verformt seine Linse.", falsch: [{ text: "Die Kamera verformt ihre Linse, das Auge verschiebt seine Linse nach vorn.", grund: "Kann sich eine Linse aus Glas in der Kamera verformen?" }, { text: "Es gibt keinen Unterschied, beide verschieben ihre Linse.", grund: "Sind die Linsen von Kamera und Auge aus demselben Stoff? Überlege, woraus jede besteht." }], hint: "Die Augenlinse ist weich." },
  { frage: "Warum hat ein Fotoapparat meist mehr als eine Linse?", richtig: "Mehrere Linsen machen das Bild schärfer.", falsch: [{ text: "Mit mehr Linsen wird das Foto viel bunter.", grund: "Linsen ändern die Farben des Bildes nicht." }, { text: "Eine einzige Linse wäre für die Kamera zu schwer.", grund: "Das Gewicht sagt nichts über das Bild. Wozu sind mehrere Linsen im Objektiv da?" }], hint: "Gute Objektive bestehen aus mehreren Linsen." },
  { frage: "Was ist der Unterschied zwischen Netzhaut und Sensor?", richtig: "Nur die Netzhaut ist mit dem Gehirn verbunden.", falsch: [{ text: "Netzhaut und Sensor sind völlig gleich aufgebaut.", grund: "Beide fangen das Bild auf. Was geschieht danach mit dem Bild im Auge und was in der Kamera?" }, { text: "Der Sensor der Kamera leitet das Bild zum Gehirn weiter.", grund: "Eine Kamera hat kein Gehirn. Der Sensor ist nicht mit einem Sehnerv verbunden." }], hint: "Nur das Auge hat einen Sehnerv." },
  { frage: "Wie passen sich Auge und Kamera an wechselndes Licht an?", richtig: "Bei beiden wird eine Öffnung größer oder kleiner.", falsch: [{ text: "Nur die Kamera kann sich an wechselndes Licht anpassen.", grund: "Was geschieht mit der Pupille, wenn es hell wird oder dunkel?" }, { text: "Nur das Auge kann sich an wechselndes Licht anpassen.", grund: "Was kann man an der Blende einer Kamera einstellen?" }], hint: "Welches Teil regelt in Auge und Kamera, wie viel Licht hineinkommt?" },
  { frage: "Ein Fotograf stellt auf einen Käfer direkt vor der Kamera scharf. Wie sehen ferne Berge im Hintergrund aus?", richtig: "unscharf, weil ihr Bild nicht auf dem Sensor liegt", falsch: [{ text: "scharf, weil große Berge immer scharf abgebildet werden", grund: "Die Größe des Gegenstands ändert nichts daran, wo sein Bild liegt. Wo liegt das scharfe Bild von fernen Dingen?" }, { text: "dunkel, weil von weit weg weniger Licht ankommt", grund: "Die Helligkeit hat damit nichts zu tun. Was ändert sich, wenn du auf etwas Nahes scharfstellst?" }], hint: "Wo liegt das scharfe Bild von nahen Dingen, und wo das von fernen?" },
  { frage: "Du schaust von einem fernen Baum auf deine Hand direkt vor dem Gesicht. Was ändert sich dabei im Auge?", richtig: "Die Augenlinse wird stärker gewölbt.", falsch: [{ text: "Die Augenlinse wird flacher.", grund: "Ein naher Gegenstand braucht eine stärker bündelnde Linse. Wie ist eine Linse mit kurzer Brennweite gewölbt?" }, { text: "Die Augenlinse bleibt immer gleich geformt.", grund: "Die Augenlinse ist weich und kann ihre Form ändern. Sonst wäre nicht Nahes und Fernes scharf." }], hint: "Die Augenlinse ist weich." },
  { frage: "Warum werden Fotos im Dunkeln oft zu dunkel, wenn die Blende klein ist?", richtig: "Durch die kleine Öffnung kommt wenig Licht auf den Sensor.", falsch: [{ text: "Eine kleine Blende macht das Licht dunkler, bevor es das Objektiv erreicht.", grund: "Vor der Blende ist das Licht gleich hell. Es kommt nur weniger davon durch die kleine Öffnung." }, { text: "Der Sensor schaltet sich im Dunkeln aus.", grund: "Der Sensor fängt auch im Dunkeln Licht auf. Es kommt nur zu wenig davon an." }], hint: "Was macht die Blende mit der Menge an Licht?" },
];


function augeFoto(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const rechts = shuffled(rng, ["Augenlinse", "Pupille mit Iris", "Netzhaut"]);
    const fs1 = fragen(rng, FOTO_S1, 2);
    const zuo = step("Welches Teil des Auges entspricht welchem Teil der Kamera? Ordne zu.", [optikbild({ motiv: "foto", marken: true }), { t: "match", left: ["Teil A", "Teil B", "Teil C"], right: rechts, answer: ["Augenlinse", "Pupille mit Iris", "Netzhaut"].map((r) => rechts.indexOf(r)) }],
      "Überlege zuerst, welches Teil der Kamera A, B und C ist. Dann überlege, was im Auge dazu passt.", "A ist das Objektiv: Es entspricht der Augenlinse. B ist die Blende: Sie entspricht der Pupille mit der Iris. C ist der Sensor: Er entspricht der Netzhaut.");
    return aufgabe("Eine Kamera von der Seite.", [zuo, ...fs1], `foto 1 ${rechts.join()} ${fs1.map((x) => x.instruction).join()}`);
  }
  if (level === 2) {
    const geg = pick(rng, ["kerze", "pfeil"] as const);
    const g = pick(rng, [5, 6, 7, 8]);
    const s0 = (g * 2) / (g - 2);
    const s = pick(rng, [s0 + 1.5, s0 - 1.2, s0 + 2]);
    const sz = { art: "linse" as const, gegenstand: geg, f: 2, g, s };
    const z = step("Schiebe den Schirm, bis das Bild scharf ist. Der Schirm entspricht dem Sensor der Kamera.", [optikbankGap({ szene: sz, ziel: "scharf", regler: ["schirm"] })],
      "Schiebe den Schirm langsam hin und her und schau, wann das Bild scharf wird.", "Das Bild ist scharf, wenn der Schirm genau dort steht, wo das Licht zusammenläuft.");
    const f2 = fragen(rng, FOTO_S2, 1);
    return aufgabe("An der Optikbank steht ein Gegenstand vor einer Sammellinse.", [z, ...f2], `foto 2 ${geg} ${g} ${s} ${f2[0]!.instruction}`);
  }
  const f3 = fragen(rng, FOTO_S3, 2);
  return aufgabe("Auge und Kamera sind sich ähnlich, aber nicht gleich.", f3, `foto 3 ${f3.map((x) => x.instruction).join()}`);
}

// ---------------------------------------------------------------------------
// optik-auge-scharf

const SCHARF_VERSUCH: { frage: string; vermutungen: string[]; richtig: string; start: number; ende: number; beob: string; erkl: string; falsch: { text: string; grund: string }[]; hint: string }[] = [
  { frage: "Du kommst aus der hellen Sonne in einen dunklen Keller. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird größer.", start: 0.9, ende: 0.1,
    beob: "Im Dunkeln wird die Pupille groß.", erkl: "Eine große Pupille lässt im Dunkeln mehr Licht ins Auge.",
    falsch: [{ text: "Die Pupille wird größer, damit das Auge im Dunkeln wärmer bleibt.", grund: "Es geht um Licht, nicht um Wärme. Die Pupille wird groß, damit mehr Licht hineinkommt." }, { text: "Die Pupille bleibt gleich, damit das Auge sich nicht anstrengt.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Wo kommt mehr Licht hin: durch ein kleines oder ein großes Loch?" },
  { frage: "Du gehst aus dem dunklen Keller in die helle Sonne. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird kleiner.", start: 0.1, ende: 0.9,
    beob: "Im Hellen wird die Pupille klein.", erkl: "Eine kleine Pupille lässt bei viel Licht nur wenig Licht hinein.",
    falsch: [{ text: "Die Pupille wird größer, damit du noch mehr Licht siehst.", grund: "Bei viel Licht würde dich zu viel Licht blenden. Die Pupille wird klein." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Zu viel Licht blendet." },
  { frage: "Im Kino wird das Licht gedimmt. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird größer.", start: 0.8, ende: 0.15,
    beob: "Im Dunkeln wird die Pupille groß.", erkl: "Eine große Pupille lässt im Dunkeln mehr Licht ins Auge.",
    falsch: [{ text: "Die Pupille wird größer, weil der Film so spannend ist.", grund: "Es geht um das Licht im Raum. Dunkel bedeutet: Die Pupille wird groß." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Wo kommt mehr Licht hin: durch ein kleines oder ein großes Loch?" },
  { frage: "Jemand leuchtet dir mit einer hellen Taschenlampe ins Gesicht. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird kleiner.", start: 0.3, ende: 0.95,
    beob: "Bei viel Licht wird die Pupille klein.", erkl: "Eine kleine Pupille lässt bei viel Licht nur wenig Licht hinein.",
    falsch: [{ text: "Die Pupille wird größer, damit du die Lampe besser siehst.", grund: "Bei viel Licht würde dich zu viel Licht blenden. Die Pupille wird klein." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Zu viel Licht blendet." },
  { frage: "Die Sonne geht unter, es wird dunkel. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird größer.", start: 0.85, ende: 0.1,
    beob: "Wenn es dunkel wird, wird die Pupille groß.", erkl: "Bei wenig Licht wird die Pupille groß, damit genug Licht hineinkommt.",
    falsch: [{ text: "Die Pupille wird kleiner, damit das Auge sich ausruht.", grund: "Bei wenig Licht braucht das Auge viel Licht. Die Pupille wird groß." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Wo kommt mehr Licht hin: durch ein kleines oder ein großes Loch?" },
  { frage: "Du kommst im Winter aus dem dunklen Haus in den hellen Schnee. Was passiert mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird kleiner.", start: 0.15, ende: 0.9,
    beob: "Im hellen Schnee wird die Pupille klein.", erkl: "Im grellen Licht schützt die kleine Pupille die Netzhaut.",
    falsch: [{ text: "Die Pupille wird größer, damit du mehr vom Schnee siehst.", grund: "Im hellen Licht reicht wenig Licht. Die Pupille wird klein." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Zu viel Licht blendet." },
  { frage: "Du schaltest im Zimmer das Licht aus. Was passiert nach einiger Zeit mit deiner Pupille?", vermutungen: ["Sie wird größer.", "Sie bleibt gleich.", "Sie wird kleiner."], richtig: "Sie wird größer.", start: 0.9, ende: 0.1,
    beob: "Im dunklen Zimmer wird die Pupille groß.", erkl: "Die große Pupille lässt mehr von dem wenigen Licht ins Auge.",
    falsch: [{ text: "Die Pupille wird kleiner, weil nichts mehr zu sehen ist.", grund: "Gerade bei wenig Licht wird die Pupille groß, damit mehr Licht hineinkommt." }, { text: "Die Pupille bleibt gleich.", grund: "Du hast gesehen, dass sich die Pupille ändert." }], hint: "Wo kommt mehr Licht hin: durch ein kleines oder ein großes Loch?" },
];
const SCHARF_GRUND_GROSS = [{ text: "Das Auge erzeugt im Dunkeln selbst Licht, dafür braucht es mehr Platz.", grund: "Das Auge erzeugt kein Licht. Es kann nur aufnehmen, was hineinfällt." }, { text: "Eine große Pupille macht das Bild auf der Netzhaut deutlich größer.", grund: "Wird das Bild größer, nur weil es dunkler wird? Was ändert sich beim Dimmen des Lichts wirklich?" }];
const SCHARF_GRUND_KLEIN = [{ text: "Helles Licht wärmt das Auge auf, die kleine Pupille lässt die Wärme nicht hinein.", grund: "Um Wärme geht es hier nicht. Was soll die Pupille bei grellem Licht für das Auge tun?" }, { text: "Eine kleine Pupille macht das Bild auf der Netzhaut deutlich kleiner.", grund: "Wird das Bild kleiner, nur weil es heller wird? Was ändert sich bei hellem Licht wirklich?" }];
const PUPILLE_FRAGEN: Frage[] = [
  { frage: "Welches Teil des Auges macht die Pupille größer oder kleiner?", richtig: "die Iris", falsch: [{ text: "die Hornhaut", grund: "Die Hornhaut ist die durchsichtige Schicht vorn. Sie ändert die Pupille nicht." }, { text: "der Sehnerv", grund: "Der Sehnerv leitet Signale zum Gehirn. Er steuert die Pupille nicht." }], hint: "Die Iris ist der farbige Ring um die Pupille." },
  { frage: "Was ist die Pupille?", richtig: "das Loch in der Iris", falsch: [{ text: "die Linse im Auge, die das Licht bündelt", grund: "Die Linse sitzt hinter der Pupille. Die Pupille ist das Loch davor." }, { text: "die Schicht, auf der das Bild entsteht", grund: "Die Pupille ist ein Loch. Auf einem Loch kann kein Bild entstehen." }], hint: "Sie sieht aus wie ein schwarzer Punkt." },
  { frage: "Warum sehen wir nach dem Ausschalten des Lichts erst nach einiger Zeit wieder etwas?", richtig: "Die Pupille braucht Zeit, um sich zu weiten.", falsch: [{ text: "Die Augenlinse muss sich erst an das Dunkel gewöhnen.", grund: "Die Linse stellt scharf. Was regelt im Dunkeln die Lichtmenge?" }, { text: "Das Licht braucht im Dunkeln länger bis zum Auge.", grund: "Licht ist immer gleich schnell. Warum dauert es dann?" }], hint: "Die Pupille muss groß werden." },
  { frage: "Was passiert, wenn plötzlich sehr viel Licht in dein Auge fällt?", richtig: "Du wirst geblendet, und die Pupille zieht sich zusammen.", falsch: [{ text: "Die Pupille wird sofort größer, damit mehr Licht hineinkommt.", grund: "Sehr viel Licht blendet schon. Hilft es dann, noch mehr Licht hineinzulassen?" }, { text: "Die Netzhaut leuchtet selbst, damit du wieder besser siehst.", grund: "Die Netzhaut erzeugt kein Licht. Sie fängt es nur auf." }], hint: "Zu viel Licht macht die Pupille klein." },
  { frage: "Warum hat jedes Auge eine Pupille, die ihre Größe ändern kann?", richtig: "So kommt immer genug Licht ins Auge.", falsch: [{ text: "So sieht das Auge im Dunkeln die Farben viel besser.", grund: "Die Farben ändern sich nicht mit der Pupille. Was regelt sie?" }, { text: "So wird das Bild auf der Netzhaut größer oder kleiner.", grund: "Wird der Baum auf der Netzhaut größer, wenn du die Pupille weitest? Was ändert sich wirklich?" }], hint: "Zu wenig Licht und zu viel Licht sind beide schlecht." },
];
const HELL_SAETZE: { satz: Teil[]; bild: "auge" | "foto" }[] = [
  { bild: "auge", satz: ["Je heller es im Raum ist, desto ", { richtig: "kleiner", falsch: ["größer", "gleich groß"] }, " wird die Pupille."] },
  { bild: "auge", satz: ["Je dunkler es im Raum ist, desto ", { richtig: "größer", falsch: ["kleiner", "gleich groß"] }, " wird die Pupille."] },
  { bild: "auge", satz: ["Eine kleine Pupille lässt ", { richtig: "weniger", falsch: ["mehr", "gleich viel"] }, " Licht ins Auge als eine große Pupille."] },
  { bild: "foto", satz: ["Je weiter die Blende geöffnet ist, desto ", { richtig: "heller", falsch: ["dunkler", "gleich hell"] }, " wird das Foto."] },
  { bild: "foto", satz: ["Bei einer fast geschlossenen Blende fällt ", { richtig: "wenig", falsch: ["viel", "gar kein"] }, " Licht auf den Sensor."] },
  { bild: "foto", satz: ["Bei wenig Licht stellt man die Blende ", { richtig: "weit auf", falsch: ["fast zu", "gar nicht ein"] }, "."] },
];
const SCHARF_ZU: { links: string; rechts: string }[] = [
  { links: "Du gehst aus der Sonne in einen dunklen Keller.", rechts: "Die Pupille wird größer." },
  { links: "Du schaust in eine helle Lampe.", rechts: "Die Pupille wird kleiner." },
  { links: "Du machst ein Nachtfoto ohne Blitz.", rechts: "Die Blende wird weit geöffnet." },
  { links: "Du machst ein Foto im Schnee bei Sonne.", rechts: "Die Blende wird fast geschlossen." },
];
/** je Zeile eine andere Fassung der Situation, die Reaktion bleibt dieselbe */
const SCHARF_ZU_VARIANTEN: string[][] = [
  ["Du gehst aus der Sonne in einen dunklen Keller.", "Im Kino geht das Licht aus.", "Du schaltest abends im Zimmer das Licht aus."],
  ["Du schaust in eine helle Lampe.", "Du kommst aus dem dunklen Haus in den hellen Schnee.", "Dir leuchtet jemand mit einer Taschenlampe ins Gesicht."],
  ["Du machst ein Nachtfoto ohne Blitz.", "Du fotografierst in einer dunklen Kirche.", "Du fotografierst bei Kerzenlicht."],
  ["Du machst ein Foto im Schnee bei Sonne.", "Du fotografierst am Strand bei grellem Sonnenlicht.", "Du fotografierst mittags in der prallen Sonne."],
];
const BLENDE_FRAGEN: Frage[] = [
  { frage: "Du schließt die Blende der Kamera fast ganz. Wie viel Licht fällt dann auf den Sensor?", richtig: "weniger Licht als vorher", falsch: [{ text: "mehr Licht als vorher", grund: "Wird die Öffnung kleiner oder größer, wenn du die Blende schließt? Wie viel Licht passt dann hindurch?" }, { text: "gleich viel Licht wie vorher", grund: "Die Blende ist ein Loch, das du verändern kannst. Was ändert sich am Licht, wenn das Loch kleiner wird?" }], hint: "Denke an die Pupille: Was passiert mit dem Licht, wenn das Loch klein wird?" },
  { frage: "Welches Teil der Kamera regelt die Lichtmenge so ähnlich wie die Pupille im Auge?", richtig: "die Blende", falsch: [{ text: "der Sensor", grund: "Der Sensor fängt das Bild auf. Welches Teil ist ein Loch, das größer und kleiner wird?" }, { text: "das Objektiv", grund: "Das Objektiv bündelt das Licht zu einem Bild. Welches Teil ist ein Loch, das größer und kleiner wird?" }], hint: "Welches Teil ist in der Kamera ein einstellbares Loch?" },
  { frage: "Warum hat eine Kamera eine einstellbare Blende?", richtig: "Damit die Lichtmenge auf dem Sensor passt.", falsch: [{ text: "Damit das Bild auf dem Sensor größer wird.", grund: "Die Größe des Bildes bestimmt die Linse. Was bestimmt die Blende?" }, { text: "Damit die Kamera Farben besser erkennt.", grund: "Mit den Farben hat die Blende nichts zu tun. Was bestimmt sie?" }], hint: "Denke an die Pupille im Auge. Was macht sie?" },
  { frage: "Du öffnest die Blende ganz weit. Was ändert sich am Bild auf dem Sensor?", richtig: "Es wird heller.", falsch: [{ text: "Es wird größer.", grund: "Die Größe des Bildes bestimmt die Linse. Was bestimmt die Blende?" }, { text: "Es wird dunkler.", grund: "Wird die Öffnung bei einer weit offenen Blende kleiner oder größer? Wie viel Licht passt dann hindurch?" }], hint: "Was macht eine große Öffnung mit der Lichtmenge?" },
];

function augeScharf(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const v = pick(rng, SCHARF_VERSUCH);
    const verm = shuffled(rng, v.vermutungen);
    const steps = vorhersageSchritte({
      frage: v.frage, vermutungen: verm, richtig: verm.indexOf(v.richtig), situation: [optikbild({ motiv: "auge", start: v.start })],
      beobachtung: v.beob, beobachtungBild: [optikbild({ motiv: "auge", regler: true, start: v.ende })], warum: "Warum ist das so?",
      erklaerung: wahl(rng, v.erkl, v.richtig === "Sie wird größer." ? SCHARF_GRUND_GROSS : SCHARF_GRUND_KLEIN), hint: v.hint, explanation: v.erkl,
    });
    const extra = fragen(rng, PUPILLE_FRAGEN, 1);
    return aufgabe("Deine Pupille reagiert auf die Helligkeit im Raum.", [...steps, ...extra], `scharf 1 ${v.frage} ${extra[0]!.instruction}`);
  }
  if (level === 2) {
    const s = sample(rng, HELL_SAETZE, 2);
    const ss = s.map((x) => step("Schiebe den Regler und ergänze den Satz.", [optikbild({ motiv: x.bild, regler: true, start: pick(rng, [0.2, 0.5, 0.8]) }), luecken(rng, x.satz)],
      x.bild === "auge" ? "Beobachte die Strahlen und den hellen Fleck auf der Netzhaut." : "Beobachte die Strahlen und den hellen Fleck auf dem Sensor.", satzAus(x.satz)));
    return aufgabe(null, ss, `scharf 2 ${s.map((x) => satzAus(x.satz)).join()}`);
  }
  const p = sample(rng, SCHARF_ZU.map((x, i) => ({ links: pick(rng, SCHARF_ZU_VARIANTEN[i]!), rechts: x.rechts })), 3);
  const z = step("Welche Situation passt zu welcher Reaktion von Auge oder Kamera?", [zuordnen(rng, p)], "Überlege: Braucht das Auge oder die Kamera hier mehr Licht oder weniger?", p.map((x) => `${x.links}: ${x.rechts}`).join("\n"));
  const fb = fragen(rng, BLENDE_FRAGEN, 1);
  return aufgabe(null, [z, ...fb], `scharf 3 ${p.map((x) => x.links).join()} ${fb[0]!.instruction}`);
}

// ---------------------------------------------------------------------------
// optik-weisses-licht

const STIMMT = 0, STIMMT_NICHT = 1;
const WEISS_KARTEN: KorbKarte[] = [
  { text: "Ein Prisma zerlegt weißes Licht.", korb: STIMMT }, { text: "Rot wird im Prisma am wenigsten abgelenkt.", korb: STIMMT },
  { text: "Das Spektrum reicht von Rot bis Violett.", korb: STIMMT }, { text: "Man kann die Farben des Spektrums wieder zu weißem Licht mischen.", korb: STIMMT },
  { text: "Der Regenbogen zeigt ein Spektrum.", korb: STIMMT }, { text: "Weißes Licht besteht aus vielen Farben.", korb: STIMMT },
  { text: "Das Prisma färbt weißes Licht ein.", korb: STIMMT_NICHT }, { text: "Das Glas des Prismas ist bunt.", korb: STIMMT_NICHT },
  { text: "Rotes Licht wird im Prisma in noch mehr Farben zerlegt.", korb: STIMMT_NICHT }, { text: "Ein Prisma macht aus Blau Rot.", korb: STIMMT_NICHT },
  { text: "Ein Prisma zerlegt nur Sonnenlicht, kein Lampenlicht.", korb: STIMMT_NICHT },
];
const WEISS_FEHLER: Record<string, string> = {
  "Das Prisma färbt weißes Licht ein.": "Alle Farben stecken schon im weißen Licht. Das Prisma lenkt sie nur unterschiedlich stark ab.",
  "Das Glas des Prismas ist bunt.": "Das Glas ist klar. Woher kommen dann die Farben?",
  "Rotes Licht wird im Prisma in noch mehr Farben zerlegt.": "Rotes Licht besteht nur aus einer Farbe. Es bleibt rot und wird nur abgelenkt.",
  "Ein Prisma zerlegt nur Sonnenlicht, kein Lampenlicht.": "Auch das weiße Licht einer Lampe besteht aus vielen Farben. Das Prisma zerlegt es genauso.",
};
const ZUSAMMEN: Record<"zurueck" | "linse", { frage: string; richtig: string; falsch: { text: string; grund: string }[]; hint: string; bild?: boolean; weiss?: boolean }[]> = {
  zurueck: [
    { frage: "Was zeigt dieser Versuch?", richtig: "Die Farben ergeben zusammen wieder weißes Licht.", falsch: [{ text: "Das zweite Prisma färbt das Licht wieder weiß ein.", grund: "Ein Prisma erzeugt keine Farben und färbt auch nichts ein. Es lenkt Licht nur ab." }, { text: "Das zweite Prisma löscht alle Farben des Spektrums aus.", grund: "Löschen kann ein Prisma nichts. Es lenkt nur ab. Wohin lenkt es die Farben?" }], hint: "Welche Farbe hat das Licht hinter dem zweiten Prisma?", weiss: true },
    { frage: "Wie läuft das Licht hinter dem zweiten, umgekehrten Prisma?", richtig: "als weißes Licht wie am Anfang", falsch: [{ text: "als Spektrum, noch breiter als vorher", grund: "Dann hätte das zweite Prisma die Farben noch weiter auseinandergelenkt. Es steht aber umgekehrt." }, { text: "gar nicht", grund: "Das Licht geht durch das Glas hindurch. Es wird nur abgelenkt." }], hint: "Das zweite Prisma macht den Weg rückwärts.", weiss: true },
    { frage: "Was sagt der Versuch über die Farben des Spektrums?", richtig: "Sie gehören alle zum weißen Licht.", falsch: [{ text: "Sie entstehen erst im Prisma aus dem Nichts.", grund: "Ein Prisma erzeugt keine Farben. Woher kommen sie dann?" }, { text: "Sie sind im Glas des Prismas versteckt.", grund: "Wären die Farben im Glas, gäbe es sie auch ohne Licht. Was geht in das Prisma hinein?" }], hint: "Wie sieht das Licht am Ende aus?", weiss: true },
    { frage: "Warum muss das zweite Prisma umgekehrt stehen?", richtig: "Es lenkt die Farben zurück zusammen.", falsch: [{ text: "Damit es auf dem Tisch nicht umfällt.", grund: "Das hat mit dem Weg des Lichts nichts zu tun. Wohin sollen die Farben laufen?" }, { text: "Damit es die Farben noch stärker macht.", grund: "Ein Prisma verstärkt keine Farben. Es lenkt sie nur ab." }], hint: "Das zweite Prisma macht den Weg des Lichts rückwärts.", bild: true },
    { frage: "Du stellst das zweite Prisma genauso hin wie das erste, nicht umgekehrt. Was passiert mit den Farben?", richtig: "Sie werden noch weiter auseinandergelenkt.", falsch: [{ text: "Sie laufen trotzdem zu weißem Licht zusammen.", grund: "Dazu müsste das zweite Prisma umgekehrt stehen. In welche Richtung lenkt es die Farben, wenn es genauso steht wie das erste?" }, { text: "Das Spektrum verschwindet hinter dem zweiten Prisma.", grund: "Das Licht geht durch das Glas hindurch und wird noch einmal abgelenkt. In welche Richtung?" }], hint: "Das zweite Prisma lenkt das Licht noch einmal ab. In welche Richtung, wenn es genauso steht wie das erste?" },
  ],
  linse: [
    { frage: "Was zeigt dieser Versuch?", richtig: "Alle Farben ergeben wieder weißes Licht.", falsch: [{ text: "Die Linse färbt das Licht am Ende weiß ein.", grund: "Die Linse erzeugt nichts. Sie lenkt nur alle Farben zu einem Punkt." }, { text: "Die Linse erzeugt zusätzliche neue Farben.", grund: "Eine Linse erzeugt keine Farben. Sie lenkt nur ab." }], hint: "Was passiert am Ort, wo alle Farben zusammentreffen?", weiss: true },
    { frage: "Wie sieht der helle Fleck aus, an dem sich die Farben treffen?", richtig: "weiß", falsch: [{ text: "bunt wie ein Regenbogen", grund: "Im Fleck liegen alle Farben übereinander. Was ergibt das zusammen?" }, { text: "schwarz", grund: "Im Fleck ist es besonders hell, weil alle Farben dort ankommen." }], hint: "Alle Farben des Spektrums liegen dort übereinander.", weiss: true },
    { frage: "Wo müssen sich alle Farben treffen, damit sie im selben Fleck liegen?", richtig: "im Brennpunkt der Sammellinse", falsch: [{ text: "direkt auf dem Glas der Linse", grund: "Auf der Linse laufen die Farben noch nebeneinander her." }, { text: "weit vor dem Prisma bei der Lampe", grund: "Vor dem Prisma gibt es noch gar kein Spektrum." }], hint: "Dort sammelt die Linse das Licht.", bild: true },
    { frage: "Was siehst du vor und hinter dem hellen Fleck?", richtig: "Dort sind die Farben wieder getrennt.", falsch: [{ text: "Dort sieht das Licht genauso aus wie im Fleck.", grund: "Der Fleck ist der Ort, an dem alle Farben zusammenlaufen. Gilt das auch vor und hinter ihm?" }, { text: "Dort ist es ganz dunkel, weil kein Licht hinkommt.", grund: "Dort fällt auch Licht hin. Es sind nur nicht alle Farben beisammen." }], hint: "Wo liegen die Farben übereinander, und wo nicht?" },
    { frage: "Wozu braucht man die Linse in diesem Versuch?", richtig: "Sie lenkt alle Farben zu einem Punkt.", falsch: [{ text: "Sie erzeugt die Farben des Spektrums.", grund: "Eine Linse erzeugt keine Farben." }, { text: "Sie vergrößert das Spektrum zu einem Bild.", grund: "Die Linse soll das Spektrum nicht größer machen, sondern zusammenführen." }], hint: "Was macht eine Sammellinse mit Licht?", bild: true },
    { frage: "Du schirmst eine Farbe vor der Linse ab. Was siehst du im Fleck?", richtig: "Der Fleck ist nicht mehr ganz weiß.", falsch: [{ text: "Der Fleck bleibt trotzdem ganz rein weiß.", grund: "Es fehlt dann ein Teil der Farben. Was ergibt das zusammen?" }, { text: "Der Fleck verschwindet ganz und es wird dunkel.", grund: "Die anderen Farben treffen weiter zusammen. Es fehlt nur eine." }], hint: "Was fehlt dann im Licht?", weiss: true },
  ],
};
const WEISS_RECHT: RechtFall[] = [
  { thema: "Prisma", richtig: "Das Prisma erzeugt die Farben nicht. Sie stecken schon im weißen Licht, und das Prisma lenkt sie nur unterschiedlich stark ab.", falsch: "Das Prisma färbt das Licht ein, weil das Glas bunt macht.", grund: "Grünes Licht bleibt hinter dem Prisma grün und wird nur abgelenkt.", falscheGruende: [{ text: "Prismen aus Glas erzeugen die Farben des Spektrums aus dem Nichts.", grund: "Ein Prisma erzeugt keine Farben, es lenkt Licht nur ab. Woher kommen dann die Farben?" }, { text: "Das Prisma mischt dem Licht beim Durchgang eine Farbe zu.", grund: "Wäre das so, würde auch grünes Licht bunt werden. Es bleibt aber grün." }], irrtum: "Wenn das Glas bunt wäre: Was würde dann mit grünem Licht geschehen? Denke an den Versuch." },
  { thema: "Rotes Licht", richtig: "Rotes Licht besteht nur aus einer Farbe. Das Prisma lenkt es nur ab und zerlegt es nicht.", falsch: "Rotes Licht wird im Prisma ebenfalls in ein ganzes Spektrum zerlegt.", grund: "In rotem Licht stecken keine anderen Farben.", falscheGruende: [{ text: "Ein Prisma zerlegt jedes Licht in alle Farben des Spektrums.", grund: "Dann hätte jede Lampe hinter dem Prisma ein Spektrum, auch eine rote. Wie sieht rotes Licht hinter dem Prisma aus?" }, { text: "Rotes Licht wird im Prisma blau, weil es stark abgelenkt wird.", grund: "Abgelenkt wird Licht, aber seine Farbe ändert sich nicht." }], irrtum: "Wie viele Farben stecken in rotem Licht? Was könnte ein Prisma da noch trennen?" },
];

function weissesLicht(level: Level, rng: Rng): Gen {
  if (level === 1) {
    return aufgabe(null, [step("Sortiere: Was stimmt über weißes Licht und das Prisma, was stimmt nicht?", [koerbe(rng, ["stimmt", "stimmt nicht"], WEISS_KARTEN, 6, WEISS_FEHLER)],
      "Was geschieht mit dem Licht im Prisma: Entstehen neue Farben, oder waren sie schon da?", "Weißes Licht besteht aus vielen Farben. Das Prisma zerlegt es, es erzeugt keine Farben.")], "weiss 1");
  }
  if (level === 2) {
    const v = pick(rng, ["zurueck", "linse"] as const);
    // höchstens eine Frage, deren Antwort oder Option „weiß“ nennt: sonst verrät sie die andere
    let fs = sample(rng, ZUSAMMEN[v], 2);
    while (fs[0]!.weiss && fs[1]!.weiss) fs = sample(rng, ZUSAMMEN[v], 2);
    const kopf = v === "zurueck" ? "Weißes Licht fällt auf ein Prisma. Hinter dem Prisma steht ein zweites Prisma, das umgekehrt aufgestellt ist." : "Weißes Licht fällt auf ein Prisma. Hinter dem Prisma steht eine Sammellinse, die das ganze Spektrum auffängt.";
    return aufgabe(kopf, fs.map((x) => step(x.frage, [...(x.bild ? [optikbild({ motiv: "prisma", variante: v })] : []), wahl(rng, x.richtig, x.falsch)], x.hint, x.richtig)), `weiss 2 ${v} ${fs.map((x) => x.frage).join()}`);
  }
  const fall = pick(rng, WEISS_RECHT);
  const beweis = fall.thema === "Prisma"
    ? step("Weißes Licht wird im Prisma in Farben zerlegt. Welche Farbe wird dabei am wenigsten vom geraden Weg abgelenkt?", [wahl(rng, "Rot", [{ text: "Violett", grund: "Wie weit wird Violett im Prisma abgelenkt? Denke an das Bild des Spektrums." }, { text: "Grün", grund: "Liegt Grün am Rand des Spektrums oder weiter innen?" }])],
      "Welche Farbe liegt am Rand des Spektrums, dort, wo der gerade Weg am nächsten ist?", "Rot wird am wenigsten abgelenkt, Violett am stärksten.")
    : step("Du nimmst aus dem Spektrum das rote Licht weg und mischst alle anderen Farben wieder zusammen. Wie sieht das Licht dann aus?", [wahl(rng, "nicht mehr ganz weiß, eher blaugrün", [{ text: "wieder ganz rein weiß, weil nur Rot fehlt", grund: "Dem Licht fehlt ein Teil der Farben. Kann es dann noch genauso aussehen wie vorher?" }, { text: "rot, so wie das Licht, das du weggenommen hast", grund: "Das Rot hast du ja weggenommen. Welche Farben bleiben übrig?" }])],
      "Was fehlt im Licht, wenn du eine Farbe wegnimmst?", "Ohne das Rot ist das Licht nicht mehr weiß, es sieht eher blaugrün aus.");
  return aufgabe(null, [beweis, ...werHatRecht(rng, fall)], `weiss 3 ${fall.thema}`);
}

// ---------------------------------------------------------------------------
// optik-versuch-planen

const AUFBAUTEN: { name: string; teile: string[] }[] = [
  { name: "eine Sammellinse ein Bild auf einen Schirm wirft", teile: ["Lampe", "Gegenstand (Dia mit Pfeil)", "Sammellinse", "Schirm"] },
  { name: "eine Kerze mit einer Sammellinse abgebildet wird", teile: ["Kerze", "Sammellinse", "Schirm"] },
  { name: "eine Lochkamera ein Bild erzeugt", teile: ["Lampe", "Gegenstand (Dia mit Pfeil)", "Lochblende", "Schirm"] },
  { name: "ein Schatten entsteht", teile: ["Lampe", "Gegenstand", "Schirm"] },
  { name: "ein Spiegelbild einer Kerze entsteht", teile: ["Kerze", "Spiegel", "Auge"] },
  { name: "ein Prisma weißes Licht in ein Spektrum zerlegt", teile: ["Lampe", "Spalt", "Prisma", "Schirm"] },
  { name: "eine Sammellinse Sonnenlicht auf Papier bündelt", teile: ["Sonne", "Sammellinse", "Papier"] },
  { name: "zwei Lampen zwei Schatten erzeugen", teile: ["die beiden Lampen", "Gegenstand", "Schirm"] },
  { name: "ein Periskop das Licht zum Auge lenkt", teile: ["Gegenstand", "oberer Spiegel", "unterer Spiegel", "Auge"] },
  { name: "eine Lupe ein vergrößertes Bild zeigt", teile: ["Gegenstand", "Lupe", "Auge"] },
];
const PLAN_FRAGEN: Frage[] = [
  { frage: "Warum steht die Lampe in solchen Aufbauten am Anfang des Lichtwegs?", richtig: "Von ihr geht das Licht aus.", falsch: [{ text: "Sie ist das schwerste Teil.", grund: "Das Gewicht spielt für den Lichtweg keine Rolle. Woher kommt das Licht?" }, { text: "Sie braucht am wenigsten Platz.", grund: "Die Größe entscheidet nicht über den Platz im Aufbau. Woher kommt das Licht?" }], hint: "Das Licht läuft von der Lampe zu den anderen Teilen." },
  { frage: "Warum zeichnest du vor dem Aufbau eine Skizze?", richtig: "Du siehst, wie die Teile stehen müssen.", falsch: [{ text: "Dann musst du den Versuch nicht aufbauen.", grund: "Die Skizze ersetzt den Aufbau nicht. Sie hilft dir, ihn zu planen." }, { text: "Dann kennst du die Ergebnisse schon vorher.", grund: "Die Ergebnisse kennst du erst nach dem Versuch. Die Skizze zeigt nur den Aufbau." }], hint: "Was zeigt dir eine Zeichnung über die Teile des Aufbaus?" },
];
const VERSUCHE: { frage: string; variablen: [{ name: string; werte: [string, string] }, { name: string; werte: [string, string] }, { name: string; werte: [string, string] }]; schluss: string; kopf: [string, string]; daten: [string, string][]; falsch: string[] }[] = [
  { frage: "Du willst herausfinden, wie der Abstand des Gegenstands die Größe des Bildes an einer Sammellinse verändert. Welcher Aufbau ist fair?", variablen: [{ name: "der Gegenstandsabstand", werte: ["Kerze nah", "Kerze weit"] }, { name: "die Linse", werte: ["Linse mit kurzer Brennweite", "Linse mit langer Brennweite"] }, { name: "der Gegenstand", werte: ["Kerze", "Pfeil"] }], schluss: "Je weiter der Gegenstand von der Linse entfernt ist, desto kleiner ist das Bild.", kopf: ["Abstand der Kerze von der Linse", "Größe des Bildes"], daten: [["nah", "groß"], ["mittel", "mittel"], ["weit", "klein"]], falsch: ["Je weiter der Gegenstand von der Linse entfernt ist, desto größer ist das Bild.", "Der Abstand des Gegenstands ändert die Größe des Bildes nicht."] },
  { frage: "Du willst herausfinden, wie die Brennweite der Linse die Größe des Bildes verändert. Welcher Aufbau ist fair?", variablen: [{ name: "die Linse", werte: ["Linse mit kurzer Brennweite", "Linse mit langer Brennweite"] }, { name: "der Gegenstandsabstand", werte: ["Kerze nah", "Kerze weit"] }, { name: "der Gegenstand", werte: ["Kerze", "Pfeil"] }], schluss: "Je kürzer die Brennweite, desto kleiner ist das Bild bei gleichem Abstand.", kopf: ["Brennweite der Linse", "Größe des Bildes"], daten: [["kurz", "klein"], ["mittel", "mittel"], ["lang", "groß"]], falsch: ["Je kürzer die Brennweite, desto größer ist das Bild bei gleichem Abstand.", "Die Brennweite ändert die Größe des Bildes nicht."] },
  { frage: "Du willst herausfinden, wie der Abstand zwischen Lampe und Gegenstand die Größe des Schattens verändert. Welcher Aufbau ist fair?", variablen: [{ name: "der Lampenabstand", werte: ["Lampe nah", "Lampe weit"] }, { name: "der Schirmabstand", werte: ["Schirm nah", "Schirm weit"] }, { name: "der Gegenstand", werte: ["Würfel", "Ball"] }], schluss: "Je näher die Lampe am Gegenstand, desto größer ist der Schatten.", kopf: ["Abstand der Lampe vom Gegenstand", "Größe des Schattens"], daten: [["nah", "groß"], ["mittel", "mittel"], ["weit", "klein"]], falsch: ["Je näher die Lampe am Gegenstand, desto kleiner ist der Schatten.", "Der Abstand der Lampe ändert die Größe des Schattens nicht."] },
  { frage: "Du willst herausfinden, wie das Loch die Helligkeit des Bildes verändert. Welcher Aufbau ist fair?", variablen: [{ name: "das Loch", werte: ["kleines Loch", "großes Loch"] }, { name: "der Schirmabstand", werte: ["Schirm nah", "Schirm weit"] }, { name: "der Gegenstandsabstand", werte: ["Pfeil nah", "Pfeil weit"] }], schluss: "Je größer das Loch, desto heller ist das Bild.", kopf: ["Größe des Lochs", "Helligkeit des Bildes"], daten: [["klein", "dunkel"], ["mittel", "hell"], ["groß", "sehr hell"]], falsch: ["Je größer das Loch, desto dunkler ist das Bild.", "Die Größe des Lochs ändert die Helligkeit des Bildes nicht."] },
  { frage: "Du willst herausfinden, wie der Abstand des Schirms vom Loch die Größe des Bildes in der Lochkamera verändert. Welcher Aufbau ist fair?", variablen: [{ name: "der Schirmabstand", werte: ["Schirm nah", "Schirm weit"] }, { name: "das Loch", werte: ["kleines Loch", "großes Loch"] }, { name: "der Gegenstand", werte: ["Pfeil", "Kerze"] }], schluss: "Je weiter der Schirm vom Loch entfernt ist, desto größer ist das Bild.", kopf: ["Abstand des Schirms vom Loch", "Größe des Bildes"], daten: [["nah", "klein"], ["mittel", "mittel"], ["weit", "groß"]], falsch: ["Je weiter der Schirm vom Loch entfernt ist, desto kleiner ist das Bild.", "Der Abstand des Schirms ändert die Größe des Bildes nicht."] },
  { frage: "Du willst herausfinden, wie der Abstand des Schirms vom Gegenstand die Größe des Schattens verändert. Welcher Aufbau ist fair?", variablen: [{ name: "der Schirmabstand", werte: ["Schirm nah", "Schirm weit"] }, { name: "der Gegenstand", werte: ["Würfel", "Ball"] }, { name: "der Lampenabstand", werte: ["Lampe nah", "Lampe weit"] }], schluss: "Je weiter der Schirm vom Gegenstand entfernt ist, desto größer ist der Schatten.", kopf: ["Abstand des Schirms vom Gegenstand", "Größe des Schattens"], daten: [["nah", "klein"], ["mittel", "mittel"], ["weit", "groß"]], falsch: ["Je weiter der Schirm vom Gegenstand entfernt ist, desto kleiner ist der Schatten.", "Der Abstand des Schirms ändert die Größe des Schattens nicht."] },
];

const MESSFEHLER: { frage: string; richtig: string; falsch: { text: string; grund: string }[]; hint: string }[] = [
  { frage: "Du misst denselben Aufbau zweimal und bekommst zwei verschiedene Werte. Was tust du?", richtig: "Du misst mehrmals und vergleichst alle Werte.", falsch: [{ text: "Du nimmst den Wert, der zu deiner Vermutung passt.", grund: "Dann bestätigst du nur, was du schon glaubst. Was sagen alle Messungen zusammen?" }, { text: "Du lässt die Messung ganz weg.", grund: "Dann hast du gar keinen Wert. Wie findest du heraus, welcher stimmt?" }], hint: "Wie kannst du herausfinden, welcher Wert zuverlässig ist?" },
  { frage: "Beim Versuch passt ein Wert gar nicht zu den anderen. Was ist die beste Reaktion?", richtig: "Du prüfst den Aufbau und misst noch einmal.", falsch: [{ text: "Du schreibst den Wert einfach so auf, dass er zu den anderen passt.", grund: "Messwerte dürfen nicht angepasst werden. Was kannst du stattdessen prüfen?" }, { text: "Du baust alles ab und hörst mit dem Versuch auf.", grund: "Ein einzelner Ausreißer ist kein Grund aufzuhören. Was kannst du prüfen?" }], hint: "Was kann bei diesem einen Wert schiefgelaufen sein?" },
  { frage: "Du misst dreimal die Höhe des Bildes: 3,9 cm, 4,0 cm und 4,1 cm. Was schreibst du als Ergebnis auf?", richtig: "ungefähr 4,0 cm, in der Mitte der drei Werte", falsch: [{ text: "4,1 cm, weil der größte Wert am besten ist", grund: "Der größte Wert ist nicht besser als die anderen. Was sagen alle drei Werte zusammen?" }, { text: "3,9 cm, weil du ihn zuerst gemessen hast", grund: "Die Reihenfolge sagt nichts über die Genauigkeit. Was sagen alle drei Werte zusammen?" }], hint: "Die drei Werte liegen eng beisammen. Wo liegt ihre Mitte?" },
];

function versuchPlanen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const a = pick(rng, AUFBAUTEN);
    const z = step(`Du baust einen Versuch auf, bei dem ${a.name}. Bringe die Teile in die richtige Reihenfolge.`, [ordnenGemischt(rng, a.teile, "In der Reihenfolge, in der das Licht sie trifft.")],
      "Wo geht das Licht los, und welches Teil trifft es zuletzt?", a.teile.map((t, i) => `${i + 1}. ${t}`).join("\n"));
    const fp = fragen(rng, PLAN_FRAGEN, 1);
    return aufgabe(null, [z, ...fp], `plan 1 ${a.name} ${fp[0]!.instruction}`);
  }
  if (level === 2) {
    const fmt = (x: number) => String(x).replace(".", ",");
    const art = pick(rng, ["linse", "loch", "schatten"] as const);
    let kopf: string, wovon: string, spalten: [string, string], xs: number[], ys: number[], satz: Teil[];
    let aendere: string, misse: string, zweites: string, wirkt: string, loesung: string;
    if (art === "linse") {
      const f = pick(rng, [8, 10, 12, 15]), H = pick(rng, [2, 3, 4]);
      xs = [1.5, 2, 3, 5].map((k) => k * f); ys = [2, 1, 0.5, 0.25].map((m) => m * H);
      kopf = `Eine Sammellinse bildet einen Gegenstand (${H} cm hoch) auf einem Schirm ab. Der Schirm folgt dem scharfen Bild.`;
      wovon = "die Größe des Bildes"; spalten = ["Abstand des Gegenstands von der Linse (cm)", "Höhe des Bildes (cm)"];
      satz = ["Je weiter der Gegenstand von der Linse entfernt ist, desto ", { richtig: "kleiner", falsch: ["größer", "gleich groß"] }, " ist das Bild."];
      aendere = "den Abstand des Gegenstands"; misse = "die Bildhöhe"; zweites = "die Linse"; wirkt = "das Bild";
      loesung = "Du änderst nur den Abstand des Gegenstands und misst, wie hoch das Bild jeweils ist.";
    } else if (art === "loch") {
      const d = pick(rng, [5, 10]), H = pick(rng, [4, 8, 12]);
      xs = [1, 2, 3, 4].map((k) => k * d); ys = [1, 2, 3, 4].map((k) => (H * k) / 4);
      kopf = `Ein Pfeil (${H} cm hoch) steht ${4 * d} cm vor einer Lochkamera. Das Bild fällt auf einen Schirm hinter dem Loch.`;
      wovon = "die Größe des Bildes in der Lochkamera"; spalten = ["Abstand des Schirms vom Loch (cm)", "Höhe des Bildes (cm)"];
      satz = ["Je weiter der Schirm vom Loch entfernt ist, desto ", { richtig: "größer", falsch: ["kleiner", "gleich groß"] }, " ist das Bild."];
      aendere = "den Abstand des Schirms"; misse = "die Bildhöhe"; zweites = "die Größe des Lochs"; wirkt = "das Bild";
      loesung = "Du änderst nur den Abstand des Schirms und misst, wie hoch das Bild jeweils ist.";
    } else {
      const G = pick(rng, [4, 8]), e = pick(rng, [20, 40]);
      xs = [10, 20, 40, 80]; ys = xs.map((d) => (G * (d + e)) / d);
      kopf = `Eine kleine Lampe beleuchtet einen Würfel (${G} cm breit). Hinter dem Würfel steht ${e} cm entfernt ein Schirm.`;
      wovon = "die Größe des Schattens"; spalten = ["Abstand der Lampe vom Würfel (cm)", "Breite des Schattens (cm)"];
      satz = ["Je weiter die Lampe vom Würfel entfernt ist, desto ", { richtig: "kleiner", falsch: ["größer", "gleich groß"] }, " ist der Schatten."];
      aendere = "den Abstand der Lampe"; misse = "die Breite des Schattens"; zweites = "die Größe des Würfels"; wirkt = "den Schatten";
      loesung = "Du änderst nur den Abstand der Lampe und misst, wie breit der Schatten jeweils ist.";
    }
    const tab = tabelle(spalten, xs.map((x, i) => [[fmt(x)], [fmt(ys[i]!)]]));
    const f1 = step("Ergänze den Satz mit Hilfe der Tabelle.", [tab, luecken(rng, satz)], art === "schatten" ? "Vergleiche die Schattenbreiten von oben nach unten." : "Vergleiche die Bildhöhen von oben nach unten.", satzAus(satz));
    const f0 = step(`Du willst untersuchen, wovon ${wovon} abhängt. Wie gehst du in der Messreihe vor?`, [wahl(rng, `Du änderst ${aendere} und misst jedes Mal ${misse}.`, [
      { text: `Du änderst ${misse} und misst ${aendere}.`, grund: `Kannst du ${misse} selbst einstellen? Was verschiebst du absichtlich, und was liest du ab?` },
      { text: `Du änderst ${aendere} und ${zweites} zugleich und misst ${misse}.`, grund: `Wenn zwei Dinge zugleich anders sind: Woher weißt du dann, was ${wirkt} verändert hat?` }])],
      "Was verschiebst du absichtlich, und was liest du dann ab?", loesung);
    return aufgabe(kopf, [f0, f1], `plan 2 ${art} ${xs.join(",")} ${ys.join(",")}`);
  }
  const v = pick(rng, VERSUCHE);
  const plan = fairerVersuch(rng, { frage: v.frage, variablen: v.variablen, hint: "Bei einem fairen Versuch änderst du nur eine Sache. Alles andere bleibt gleich.", erkl: "Nur eine Sache ist anders. Dann weißt du, woher ein Unterschied kommt." });
  const mf = pick(rng, MESSFEHLER);
  const schluss = step(mf.frage, [wahl(rng, mf.richtig, mf.falsch)], mf.hint, mf.richtig);
  return aufgabe(null, [plan, schluss], `plan 3 ${v.frage}`);
}

// ---------------------------------------------------------------------------

export const phy5OptikLinseBlocks: BlockDef[] = [
  block("optik-linse-brennpunkt", linseBrennpunkt),
  block("optik-linse-konstruktion", linseKonstruktion),
  block("optik-linse-alltag", linseAlltag),
  block("optik-auge-abbildung", augeAbbildung),
  block("optik-auge-foto", augeFoto),
  block("optik-auge-scharf", augeScharf),
  block("optik-weisses-licht", weissesLicht),
  block("optik-versuch-planen", versuchPlanen),
];
