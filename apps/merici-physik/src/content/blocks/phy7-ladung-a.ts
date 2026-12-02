// Physik 7, Abschnitt 4.1 Die elektrische Ladung: ladung-reiben, ladung-arten, ladung-kraftpfeile, ladung-elektronen.
// Format „ladung“ (Reiben mit wandernden Elektronen, Anziehung und Abstoßung, Ladungszeichen), kraftpfeile für die Kräfte zwischen Ladungen.
// Jahrgang 7: nur Elektronen wandern, die positiven Ladungen bleiben im Körper; Gesamtladung bleibt gleich; gleichnamig stößt ab, ungleichnamig zieht an.
import type { BlockDef, Content, KraftGap, KraftSzene, LadungArt, LadungBeobachtung, LadungGap, Level, PfeilAnzeige, PfeilFehler, PfeilZiel, Rng } from "../types";
import { eNach, elektronenWort, ladungLoesungen, wirkungWahr, zielStriche, zielWort } from "../physik/ladung";
import { aufgabe, block, koerbe, ordnenGemischt, pick, sample, step, text, vorhersageSchritte, werHatRecht, type Gen, type KorbKarte, type RechtFall } from "./phy5-kit";
import { koerper, ladungBild, ladungGap, REIBPAARE } from "./phy7-ladung-kit";
import { frageSchritt, gross, verb, waehle, WORT, type Fr, type Gr } from "./phy7-ladung-util";
import { vektorMath } from "../physik/pfeile";

// ---------------------------------------------------------------------------
// ladung-reiben: Aufladen durch Reiben

const GR_MAGNET = (n: string): Gr => ({ text: `${gross(n)} ist zu einem Magneten geworden.`, grund: "Papier wird von einem Magneten nicht angezogen, auch nicht von einem starken. Hier zieht der Körper an, weil er beim Reiben geladen wurde.", code: "ladung.magnetismus", tag: "Magnet" });

function reibenFragen(a: LadungArt): Fr[] {
  const A = WORT[a].nom;
  return [
    { frage: `Nach dem Reiben zieht ${A} die Papierschnipsel an. Was hat sich beim Reiben verändert?`, richtig: `${gross(A)} ist elektrisch geladen.`,
      falsch: [GR_MAGNET(A), { text: `${gross(A)} ist schwerer geworden.`, grund: "Beim Reiben wird nichts merklich schwerer. Verändert hat sich etwas anderes: Der Körper ist elektrisch geladen.", code: "ladung.schwerer", tag: "schwerer" },
        { text: `${gross(A)} ist warm geworden und die warme Luft hebt das Papier.`, grund: "Warm wird es beim Reiben nur ein ganz klein wenig. Die Schnipsel springen, weil der Körper elektrisch geladen ist.", code: "ladung.waerme-statt-ladung", tag: "Wärme" }],
      hint: "Ohne Reiben passiert nichts. Was hat sich beim Reiben am Körper verändert?", erklaerung: "Durch das Reiben wird der Körper elektrisch geladen. Ein geladener Körper zieht leichte Papierschnipsel an." },
    { frage: "Erst nach dem Reiben springen die Schnipsel hoch. Was folgt daraus?", richtig: "Erst durch das Reiben wird der Körper geladen.",
      falsch: [{ text: "Der Körper ist schon vorher geladen, das Reiben macht ihn nur warm.", grund: "Dann würden die Schnipsel auch ohne Reiben springen. Sie springen erst nach dem Reiben.", code: "ladung.schon-geladen", tag: "schon vorher" },
        { text: "Das Papier wird beim Reiben auch geladen.", grund: "Das Papier wird nicht gerieben. Der geriebene Körper wird geladen und zieht das Papier an.", code: "ladung.papier-geladen", tag: "Papier gerieben" },
        GR_MAGNET("der Körper")],
      hint: "Vergleiche vor und nach dem Reiben.", erklaerung: "Vor dem Reiben ist der Körper ungeladen, nach dem Reiben geladen. Nur der geladene Körper zieht Papier an." },
    // Schritt 3 und 4 fragen etwas Neues (anderer Körper), nicht den Versuch aus Schritt 1 noch einmal
    { frage: "Wie prüfst du, ob ein anderer Körper geladen ist?", richtig: "Ich halte ihn an Papierschnipsel und beobachte sie.",
      falsch: [{ text: "Ich wiege ihn genau.", grund: "Ein geladener Körper wiegt praktisch genauso viel wie vorher. Man erkennt Ladung an ihrer Wirkung auf Papierschnipsel.", code: "ladung.leichter", tag: "wiegen" },
        { text: "Ich fühle, ob er kälter ist.", grund: "Die Temperatur sagt nichts darüber, ob ein Körper geladen ist.", code: "ladung.temperatur", tag: "Temperatur" },
        { text: "Ich schaue, ob er die Farbe wechselt.", grund: "Beim Aufladen ändert sich die Farbe nicht. Man erkennt Ladung an ihrer Wirkung, zum Beispiel an angezogenen Papierschnipseln.", code: "ladung.farbe", tag: "Farbe" }],
      hint: "Woran hast du im Versuch gesehen, dass etwas passiert ist?", erklaerung: "Geladene Körper ziehen leichte ungeladene Körper wie Papierschnipsel an. Daran erkennt man die Ladung." },
    { frage: "Du willst einen Plastiklöffel aufladen. Was tust du?", richtig: "Ich reibe ihn kräftig an einem Wolltuch.",
      falsch: [{ text: "Ich erwärme ihn auf der Heizung.", grund: "Wärme lädt einen Körper nicht auf. Geladen wird er, wenn zwei Stoffe aneinander gerieben werden.", code: "ladung.waerme-statt-ladung", tag: "Wärme" },
        { text: "Ich mache ihn nass.", grund: "Ein nasser Körper lädt sich schlecht auf, denn Wasser leitet die Ladung ab. Aufgeladen wird durch Reiben.", code: "ladung.nass-laden", tag: "nass" },
        { text: "Ich halte ihn an einen Magneten.", grund: "Ein Magnet lädt nicht auf. Ein Körper wird geladen, wenn zwei Stoffe aneinander gerieben werden.", code: "ladung.magnetismus", tag: "Magnet" }],
      hint: "Denk an deinen Versuch mit dem Tuch.", erklaerung: "Zwei Stoffe aneinander reiben lädt sie auf." },
  ];
}

const REIBEN_AUFTRAG = (A: string, B: string, n: number) => [
  `Reibe ${A} ${B}. Halte ihn danach über die Papierschnipsel.`,
  `Reibe ${A} mehrmals ${B} und beobachte die Papierschnipsel.`,
  `Probiere es aus: Reibe ${A} kräftig ${B} und beobachte die Papierschnipsel.`,
][n]!;

const FEUCHT: (RechtFall & { massnahme: string })[] = [
  { thema: "Der Luftballon bei Regenwetter", hint: "Vergleiche trockene und feuchte Luft. Wo bleibt die Ladung eher auf dem Körper?", richtig: "Bei feuchter Luft verliert der geriebene Ballon seine Ladung schneller.", falsch: "Bei feuchter Luft bleibt die Ladung auf dem Ballon besonders gut.",
    grund: "Ein dünner Wasserfilm auf dem Ballon leitet die Elektronen ab.",
    falscheGruende: [{ text: "Wasser ist selbst geladen und macht den Ballon stärker.", grund: "Wasser ist ungeladen. Es leitet aber ein wenig, und dadurch fließt die Ladung ab." }, { text: "Feuchte Luft drückt die Ladung in den Ballon hinein.", grund: "Die Luft drückt keine Ladung hinein. Der Wasserfilm leitet Ladung ab." }],
    irrtum: "Bei feuchter Luft hält der Ballon seine Ladung schlechter.", massnahme: "" },
  { thema: "Haare im Winter und an einem feuchten Sommertag", hint: "Vergleiche trockene und feuchte Luft. Wo bleibt die Ladung eher auf den Haaren?", richtig: "Nach dem Kämmen stehen die Haare im trockenen Winter eher ab.", falsch: "Nach dem Kämmen stehen die Haare im feuchten Sommer eher ab.",
    grund: "In trockener Luft bleibt die Ladung auf den Haaren, und sie stoßen sich ab.",
    falscheGruende: [{ text: "Feuchte Luft macht die Haare schwer, deshalb bleiben sie unten liegen.", grund: "Das Gewicht erklärt nicht, warum Haare abstehen. Wichtig ist, ob die Ladung auf den Haaren bleibt." }, { text: "Im Winter sind die Haare kälter und reiben deshalb stärker am Kamm.", grund: "Die Temperatur der Haare ist nicht entscheidend. Wichtig ist, ob die Ladung auf den Haaren bleibt." }],
    irrtum: "Bei feuchter Luft stehen die Haare nach dem Kämmen weniger ab.", massnahme: "" },
  { thema: "Der Folienstreifen nach dem Spülen", hint: "Vergleiche einen trockenen und einen nassen Körper. Wo bleibt die Ladung eher?", richtig: "Ein nasser Folienstreifen lässt sich kaum aufladen.", falsch: "Ein nasser Folienstreifen lässt sich besonders gut aufladen.",
    grund: "Das Wasser auf der Folie leitet die Ladung sofort wieder ab.",
    falscheGruende: [{ text: "Nasse Folie ist glatter und deshalb ungeladen.", grund: "Es liegt nicht an der Glätte. Das Wasser leitet die Ladung ab." }, { text: "Das Wasser nimmt die Elektronen auf und behält sie.", grund: "Das Wasser behält sie nicht. Es leitet die Elektronen weiter, sodass sie abfließen." }],
    irrtum: "Ein nasser Folienstreifen lässt sich schlechter aufladen.", massnahme: "" },
  { thema: "Der Kamm nach dem Duschen", hint: "Wie ist die Luft im Bad? Was bedeutet das für die Ladung auf dem Kamm?", richtig: "Im Badezimmer zieht ein geriebener Kamm kaum Papier an.", falsch: "Im Badezimmer zieht ein geriebener Kamm Papier besonders stark an.",
    grund: "In feuchter Luft fließt die Ladung vom Kamm über einen Wasserfilm ab.",
    falscheGruende: [{ text: "Der Kamm wird im Bad warm und lädt sich deshalb nicht auf.", grund: "Warm ist nicht der Grund. Die Ladung fließt über den Wasserfilm ab." }, { text: "Die Ladung wird in feuchter Luft stärker, aber das Papier kann sie nicht spüren.", grund: "In feuchter Luft wird die Ladung nicht stärker, sie fließt ab." }],
    irrtum: "Im Bad klappt der Versuch schlechter, nicht besser.", massnahme: "" },
  { thema: "Der Versuch im Schwimmbad", hint: "Vergleiche Schwimmbad und Klassenraum. Wo bleibt die Ladung eher auf den Körpern?", richtig: "Im Schwimmbad klappt das Aufladen durch Reiben schlechter als im Klassenraum.", falsch: "Im Schwimmbad klappt das Aufladen durch Reiben besser als im Klassenraum.",
    grund: "Das Wasser auf den Körpern leitet die Ladung ab.",
    falscheGruende: [{ text: "Die warme Luft im Schwimmbad nimmt die Ladung mit.", grund: "Warme Luft nimmt keine Ladung mit. Der Wasserfilm auf den Körpern lässt die Ladung abfließen." }, { text: "Das Chlor im Wasser zerstört die Ladung.", grund: "Ladung wird nicht zerstört. Das Wasser auf den Körpern leitet sie ab." }],
    irrtum: "Im Schwimmbad klappt das Aufladen schlechter als im Klassenraum.", massnahme: "" },
];
/** Körper, um den es in der Geschichte geht (gleiche Reihenfolge wie FEUCHT); ohne Angabe: beliebiges Reibpaar */
const FEUCHT_ART: (LadungArt | undefined)[] = ["ballon", "kamm", "folie", "kamm", undefined];
const MASSNAHME: Fr = { frage: "Was solltest du tun, damit der Versuch bei feuchtem Wetter gelingt?", richtig: "Körper und Tuch gut trocknen, dann reiben.",
  falsch: [{ text: "Mit einem nassen Tuch reiben, dann ist der Kontakt besser.", grund: "Ein nasses Tuch leitet die Ladung ab. Der Körper bleibt ungeladen.", code: "ladung.nass-hilft", tag: "nass reiben" },
    { text: "Den Körper vorher mit Wasser besprühen.", grund: "Wasser leitet die Ladung ab. Der Körper müsste trocken sein.", code: "ladung.nass-hilft", tag: "nass reiben" },
    { text: "Viel langsamer reiben.", grund: "Die Reibgeschwindigkeit ist nicht der Grund. Wichtig ist, dass kein Wasser die Ladung abführt.", code: "ladung.langsam-reiben", tag: "langsamer" }],
  hint: "Was war in den Aussagen aus dem Klassenchat anders als im trockenen Klassenraum?", erklaerung: "Trockene Körper in trockener Luft halten die Ladung. Wasser leitet sie ab." };

function ladungReiben(level: Level, rng: Rng): Gen {
  const paar = pick(rng, REIBPAARE);
  const a = paar.a, b = paar.b, A = WORT[a], B = WORT[b];
  const geber = paar.abgeber === 0 ? a : b, nehmer = paar.abgeber === 0 ? b : a;
  const G = WORT[geber], N = WORT[nehmer];
  if (level === 1) {
    const f = pick(rng, reibenFragen(a));
    const versuch = step(REIBEN_AUFTRAG(A.akk, B.an, pick(rng, [0, 1, 2])), [ladungGap({ modus: "reiben", koerper: [koerper(a, 0), koerper(b, 0)], abgeber: paar.abgeber, anzeige: "keine" })],
      "Halte den geriebenen Körper nah an die Papierschnipsel.", "Der geriebene Körper hebt die Papierschnipsel an.");
    return aufgabe(null, [versuch, frageSchritt(rng, f)], `reiben 1 ${a} ${b}`);
  }
  if (level === 2) {
    const anzeige = pick(rng, ["zeichen", "zeichen", "gesamt"] as const);
    const anweisung = pick(rng, [
      `Reibe ${A.akk} ${B.an} und prüfe deine Vermutung.`,
      `Du reibst ${A.akk} ${B.an}. Schau genau hin, was mit den Elektronen passiert.`,
      `Reibe ${A.akk} ${B.an}.`,
]);
    const versuch = step(anweisung, [ladungGap({ modus: "reiben", koerper: [koerper(a, 0), koerper(b, 0)], abgeber: paar.abgeber, anzeige, richtungWaehlen: true })],
      "Nur Elektronen können wandern. Wer Elektronen bekommt, wird negativ.", `${gross(N.nom)} ${verb(nehmer, "hat", "haben")} danach Elektronen zu viel und ${verb(nehmer, "wird", "werden")} negativ. ${gross(G.nom)} ${verb(geber, "hat", "haben")} zu wenige und ${verb(geber, "wird", "werden")} positiv.`);
    // Erhaltung statt „Welcher Satz beschreibt den Vorgang?“: Der Weg von Schritt 1 sagt schon, wohin die Elektronen wandern
    const erhaltung = step("Was gilt für die Gesamtladung beider Körper (ihre Summe) beim Reiben?", [waehle(rng, "Sie bleibt gleich: Was der eine abgibt, nimmt der andere auf.", [
      { text: "Sie wird größer, weil beim Reiben neue Ladung entsteht.", grund: "Es entsteht keine Ladung. Elektronen wandern nur von einem Körper zum anderen.", code: "ladung.ladung-entsteht", tag: "Ladung entsteht" },
      { text: "Sie wird kleiner, weil Elektronen verschwinden.", grund: "Kein Elektron verschwindet. Was der eine abgibt, nimmt der andere auf.", code: "ladung.gesamt-nicht-gleich", tag: "Elektronen verschwunden" },
      { text: "Sie ist danach negativ, weil beide Körper negativ sind.", grund: "Ein Körper hat Elektronen abgegeben. Er hat danach zu wenige. Die Gesamtladung bleibt gleich.", code: "ladung.gesamt-nicht-gleich", tag: "beide negativ" },
    ])], "Wohin gehen die Elektronen beim Reiben?", "Die Gesamtladung bleibt beim Reiben gleich: Elektronen wandern nur von einem Körper zum anderen.");
    const reihenfolge = step("Bringe den Vorgang in die richtige Reihenfolge.", [ordnenGemischt(rng, [
      `Du reibst ${A.akk} ${B.an}.`, `Elektronen wandern ${G.von} ${N.zu}.`,
      `${gross(N.nom)} ${verb(nehmer, "ist", "sind")} negativ, ${G.nom} ${verb(geber, "ist", "sind")} positiv.`, "Die geladenen Körper ziehen Papierschnipsel an."], "zuerst oben, zuletzt unten")],
      "Was passiert zuerst, was ist das Ergebnis?", "Reiben, Elektronen wandern, Körper sind geladen, Wirkung auf Papier.");
    return aufgabe(null, [versuch, pick(rng, anzeige === "gesamt" ? [reihenfolge] : [erhaltung, reihenfolge])], `reiben 2 ${a} ${b} ${anweisung}`);
  }
  // Stufe 3: Feuchtigkeit. Der Trockenversuch gehört zum Körper der Geschichte (Ballon, Kamm, Folie), sonst reibt das Kind etwas ganz anderes.
  const fallNr = Math.floor(rng() * FEUCHT.length);
  const fall = FEUCHT[fallNr]!;
  const steps = werHatRecht(rng, fall);
  const art3 = FEUCHT_ART[fallNr];
  const paar3 = art3 ? REIBPAARE.find((x) => x.a === art3)! : paar;
  const a3 = paar3.a, b3 = paar3.b, A3 = WORT[a3], B3 = WORT[b3];
  const trocken = step(`Reibe ${A3.akk} ${B3.an} und beobachte die Papierschnipsel.`, [ladungGap({ modus: "reiben", koerper: [koerper(a3, 0), koerper(b3, 0)], abgeber: paar3.abgeber, anzeige: "keine" })],
    "Halte den geriebenen Körper nah an die Papierschnipsel.", "Der geriebene Körper hebt die Papierschnipsel an.");
  return aufgabe(null, [trocken, ...steps.map((s, i) => (i === 0 ? { ...s, hint: fall.hint ?? s.hint } : s)), frageSchritt(rng, MASSNAHME)], `reiben 3 ${fall.thema} ${a3} ${b3}`);
}
export const ladungReibenBlock: BlockDef = block("ladung-reiben", ladungReiben);

// ---------------------------------------------------------------------------
// ladung-arten: Zwei Ladungsarten, Anziehung und Abstoßung

const KOERPER_ARTEN: LadungArt[] = ["kunststoffstab", "ballon", "folie", "kamm", "kugel"];
const PAAR_KARTEN: (KorbKarte & { fehler: string })[] = [
  { text: "zwei positiv geladene Körper", korb: 1, fehler: "Gleichnamige Ladungen stoßen sich ab, auch wenn beide positiv sind." },
  { text: "zwei negativ geladene Körper", korb: 1, fehler: "Gleichnamige Ladungen stoßen sich ab, auch wenn beide negativ sind." },
  { text: "ein positiver und ein negativer Körper", korb: 0, fehler: "Ungleichnamige Ladungen ziehen sich an." },
  { text: "zwei gleichnamig geladene Körper", korb: 1, fehler: "Gleichnamig heißt: gleiche Ladungsart. Gleichnamige Ladungen stoßen sich ab." },
  { text: "zwei ungleichnamig geladene Körper", korb: 0, fehler: "Ungleichnamig heißt: verschiedene Ladungsarten. Ungleichnamige Ladungen ziehen sich an." },
  { text: "zwei Körper mit entgegengesetzter Ladung", korb: 0, fehler: "Entgegengesetzte Ladungen sind ungleichnamig. Sie ziehen sich an." },
  { text: "zwei Körper mit Elektronenüberschuss", korb: 1, fehler: "Beide sind negativ geladen, also gleichnamig. Gleichnamige Ladungen stoßen sich ab." },
  { text: "ein Körper mit Elektronenmangel und ein Körper mit Elektronenüberschuss", korb: 0, fehler: "Der eine ist positiv, der andere negativ geladen. Ungleichnamige Ladungen ziehen sich an." },
  { text: "zwei Körper mit Elektronenmangel", korb: 1, fehler: "Beide sind positiv geladen, also gleichnamig. Gleichnamige Ladungen stoßen sich ab." },
];

interface VorhersageFall { situation: string; k: [LadungArt, number][]; anziehen: boolean; warum: Gr[]; grund: string; ungeladen?: boolean; namen?: boolean }
function vorhersageFall(rng: Rng): VorhersageFall {
  const typ = pick(rng, ["gleich", "verschieden", "zeichen", "zeichen", "neutral"] as const);
  if (typ === "gleich") {
    const a = pick(rng, ["ballon", "kunststoffstab", "folie"] as const);
    const n = pick(rng, [2, 3]);
    const pl = a === "ballon" ? "Luftballons" : a === "kunststoffstab" ? "Kunststoffstäbe" : "Folienstreifen";
    return { situation: `Zwei gleiche ${pl} wurden gleich lang am Wolltuch gerieben.`, k: [[a, n], [a, n]], anziehen: false,
      grund: "Sie stoßen sich ab, weil beide negativ geladen sind, also gleichnamig.",
      warum: [{ text: "Sie stoßen sich ab, weil beide gleich gebaut sind, also gleichartig.", grund: "Der Bau spielt keine Rolle. Beide sind negativ, also gleichnamig. Sie stoßen sich ab.", code: "ladung.gleich-zieht-an", tag: "gleich zieht an" }, { text: "Sie stoßen sich ab, weil beide verschieden geladen sind, also ungleichnamig.", grund: "Beide wurden gleich gerieben und sind negativ, also gleichnamig. Verschieden geladene Körper ziehen sich an.", code: "ladung.gleichnamig-abstossen", tag: "verschieden geladen" }] };
  }
  if (typ === "verschieden") {
    const [x, y] = pick(rng, [["kunststoffstab", "glasstab"], ["folie", "glasstab"], ["ballon", "glasstab"]] as [LadungArt, LadungArt][]);
    return { situation: `${gross(WORT[x].nom)} und der Glasstab wurden am selben Wolltuch gerieben.`, k: [[x, 2], [y, -2]], anziehen: true,
      grund: "Sie ziehen sich an, weil sie verschieden geladen sind, also ungleichnamig.",
      warum: [{ text: "Sie ziehen sich an, weil beide geladen sind, also gleichartig.", grund: "Es kommt auf die Ladungsart an. Nur verschiedene Ladungsarten ziehen sich an.", code: "ladung.gleichnamig-abstossen", tag: "geladen = anziehen" }, { text: "Sie ziehen sich an, weil sie gleich geladen sind, also gleichnamig.", grund: "Gleich geladene Körper stoßen sich ab. Hier sind die Ladungsarten verschieden.", code: "ladung.gleich-zieht-an", tag: "gleich geladen" }] };
  }
  if (typ === "zeichen") {
    const e1 = pick(rng, [-3, -2, -1, 1, 2, 3]), e2 = pick(rng, [-3, -2, -1, 1, 2, 3]);
    const [x, y] = sample(rng, ["kugel", "kunststoffstab", "ballon", "folie"] as LadungArt[], 2);
    const gleich = Math.sign(e1) === Math.sign(e2);
    return { situation: `${gross(WORT[x].nom)} und ${WORT[y].nom} sind geladen.`, k: [[x, e1], [y, e2]], anziehen: !gleich,
      grund: gleich ? `Sie stoßen sich ab, weil beide ${e1 > 0 ? "negativ" : "positiv"} geladen sind, also gleichnamig.` : "Sie ziehen sich an, weil sie verschieden geladen sind, also ungleichnamig.",
      warum: gleich
        ? [{ text: "Sie stoßen sich ab, weil sie verschieden geladen sind, also ungleichnamig.", grund: "Beide Körper haben dasselbe Vorzeichen, sie sind gleichnamig geladen. Verschieden geladene Körper ziehen sich an.", code: "ladung.gleichnamig-abstossen", tag: "gleichnamig" }, { text: "Sie stoßen sich ab, weil einer von beiden ungeladen ist, also neutral.", grund: "Beide Körper sind geladen, und zwar gleichnamig. Das ist der Grund.", code: "ladung.keine-wirkung", tag: "ungeladen" }]
        : [{ text: "Sie ziehen sich an, weil sie gleich geladen sind, also gleichnamig.", grund: "Die beiden Körper sind verschieden geladen, also ungleichnamig. Gleichnamige Ladungen würden sich abstoßen.", code: "ladung.ungleichnamig-anziehen", tag: "ungleichnamig" }, { text: "Sie ziehen sich an, weil einer davon ungeladen ist, also neutral.", grund: "Beide Körper sind geladen, und zwar verschieden. Das ist der Grund.", code: "ladung.keine-wirkung", tag: "keine Wirkung" }] };
  }
  const x = pick(rng, ["kugel", "kunststoffstab", "ballon"] as LadungArt[]);
  const e1 = pick(rng, [-2, -1, 1, 2]);
  return { situation: x === "kugel" ? "Körper A ist geladen, Körper B ist ungeladen." : `${gross(WORT[x].nom)} ist geladen, die Kugel ist ungeladen.`, k: [[x, e1], ["kugel", 0]], anziehen: true, ungeladen: true, namen: x === "kugel",
    grund: "Sie ziehen sich an, weil sich die Ladungen im ungeladenen Körper verschieben.",
    warum: [{ text: "Sie ziehen sich an, weil beide Körper genau gleich stark geladen sind.", grund: "Ein Körper ist ungeladen. Er wird angezogen, weil sich seine Ladungen verschieben.", code: "ladung.neutral-angezogen", tag: "beide geladen" }, { text: "Sie ziehen sich an, weil der ungeladene Körper leichter zu bewegen ist.", grund: "Das Gewicht ist nicht der Grund. Die Ladungen im ungeladenen Körper verschieben sich.", code: "ladung.neutral-abgestossen", tag: "leichter" }] };
}

/** Rätsel: 3 oder 4 Körper, der erste ist vorgegeben; die Beobachtungen legen die übrigen Ladungen eindeutig fest */
function raetsel(rng: Rng): LadungGap {
  for (let versuch = 0; versuch < 400; versuch++) {
    const n = pick(rng, [3, 3, 4]);
    const e = Array.from({ length: n }, (_, i) => (i === 0 ? pick(rng, [-2, -1, 1, 2]) : pick(rng, [-2, -1, -1, 1, 1, 2, 0])));
    const paare: [number, number][] = [];
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (wirkungWahr(e[a]!, e[b]!) !== 3) paare.push([a, b]);
    const k = Math.min(paare.length, pick(rng, [n - 1, n, n + 1]));
    if (k >= (n * (n - 1)) / 2) continue;
    const wahl = sample(rng, paare, k);
    const bs: LadungBeobachtung[] = wahl.map(([a, b]) => ({ a, b, wirkung: wirkungWahr(e[a]!, e[b]!) === 2 ? "abstossen" : "anziehen" }));
    const arten = Array.from({ length: n }, () => pick(rng, ["kugel", "kugel", "ballon", "kunststoffstab"] as LadungArt[]));
    const gap: LadungGap = { gap: "ladung", modus: "zeichen", anzeige: "keine", beobachtungen: bs, koerper: e.map((x, i) => koerper(arten[i]!, x, { name: "ABCD"[i]!, ...(i === 0 ? { fest: true } : {}) })) };
    if (ladungLoesungen(gap) === 1) return gap;
  }
  throw new Error("Ladung: kein eindeutiges Rätsel gefunden");
}

function ladungArten(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const n = pick(rng, [2, 3]);
    const arten = sample(rng, KOERPER_ARTEN, n);
    const e = Array.from({ length: n }, () => pick(rng, [-3, -2, -1, 1, 2, 3]));
    const gap = step(n === 2 ? "Was passiert zwischen den beiden Körpern?" : "Was passiert jeweils zwischen zwei nebeneinander hängenden Körpern?", [ladungGap({ modus: "wirkung", koerper: arten.map((art, i) => koerper(art, e[i]!)), anzeige: "zeichen" })],
      "Schau, ob die Zeichen der beiden Körper gleich oder verschieden sind.", "Gleiche Ladungsart: abstoßen. Verschiedene Ladungsart: anziehen.");
    const karten = sample(rng, PAAR_KARTEN, 10);
    const sortieren = step("Sortiere: Was passiert bei diesen Paaren?", [koerbe(rng, ["ziehen sich an", "stoßen sich ab"], karten, 5, Object.fromEntries(karten.map((k) => [k.text, k.fehler])))],
      "Gleichnamig heißt gleiche Ladungsart, ungleichnamig verschiedene. Elektronenüberschuss ist negativ, Elektronenmangel positiv.", "Gleichnamige Ladungen stoßen sich ab, ungleichnamige ziehen sich an.");
    return aufgabe(null, [gap, sortieren], `arten 1 ${arten.join(",")} ${e.join(",")}`);
  }
  if (level === 2) {
    const f = vorhersageFall(rng);
    const koerperL = f.k.map(([art, e], i) => koerper(art, e, f.namen ? { name: "AB"[i]! } : {}));
    const ant = f.anziehen ? "Die Körper ziehen sich an." : "Die Körper stoßen sich ab.";
    const steps = vorhersageSchritte({
      frage: "Was passiert, wenn die beiden Körper sich nahe kommen?", situation: [text(f.situation), ladungBild(koerperL, f.ungeladen ? "zeichen" : "gesamt")],
      vermutungen: ["Sie ziehen sich an.", "Sie stoßen sich ab.", "Sie wirken nicht aufeinander."], richtig: f.anziehen ? 0 : 1,
      versuch: step("Die Körper hängen jetzt nebeneinander. Was passiert?", [ladungGap({ modus: "wirkung", koerper: koerperL, anzeige: f.ungeladen ? "zeichen" : "gesamt" })], f.ungeladen ? "Denk an deinen Versuch mit dem Kamm. Wie reagiert ein ungeladener Körper auf einen geladenen?" : "Vergleiche die Zeichen der beiden Körper.", ant),
      beobachtung: ant, warum: "Warum ist das so?", erklaerung: waehle(rng, f.grund, f.warum), hint: f.ungeladen ? "Was passiert mit den Ladungen im ungeladenen Körper, wenn der geladene Körper kommt?" : "Haben beide dieselbe Ladungsart (gleichnamig) oder verschiedene (ungleichnamig)?", explanation: f.grund,
    });
    return aufgabe(null, steps, `arten 2 ${f.situation}`);
  }
  const g = raetsel(rng);
  const rat: Content = { t: "ladung", draw: g };
  const n = g.koerper.length, namen = "ABCD".slice(0, n);
  const beobachtet = new Set((g.beobachtungen ?? []).map((o) => `${Math.min(o.a, o.b)}${Math.max(o.a, o.b)}`));
  const offen = ([[1, 2], [0, 2], [0, 1], [1, 3], [2, 3], [0, 3]] as [number, number][]).filter(([x, y]) => x < n && y < n).filter(([x, y]) => !beobachtet.has(`${x}${y}`));
  const s1 = step(`Bestimme die Ladung von ${namen.slice(1).split("").join(", ").replace(/, ([A-D])$/, " und $1")}.`, [rat],
    "Fang bei einem Paar an, das sich abstößt. Beide haben dieselbe Ladungsart. Ziehen sich zwei an, ist die Ladung verschieden oder einer ist ungeladen.",
    "Abstoßen verrät gleichnamige Ladung. Anziehen heißt verschiedene Ladung oder ein ungeladener Körper. Alle Beobachtungen zusammen lassen nur eine Lösung.");
  if (!offen.length) return aufgabe(null, [s1], "arten 3 a");
  const [p, q] = pick(rng, offen);
  const nach = step(`Jetzt ist die Ladung aller Körper bekannt. Was passiert, wenn du ${"ABCD"[p]} und ${"ABCD"[q]} nahe zusammenbringst?`, [ladungGap({ modus: "wirkung", koerper: g.koerper.map((k) => ({ ...k, fest: undefined })), paare: [[p, q]], anzeige: "gesamt" })],
    "Vergleiche die Ladungen der beiden Körper.", "Gleichnamig stößt ab, ungleichnamig zieht an, ein ungeladener Körper wird angezogen.");
  return aufgabe(null, [s1, nach], "arten 3 b");
}
export const ladungArtenBlock: BlockDef = block("ladung-arten", ladungArten);

// ---------------------------------------------------------------------------
// ladung-kraftpfeile: Kräfte zwischen geladenen Körpern (qualitativ, ohne Maßstab: nur gleich lang oder nicht)

const KR = 1.0, Y = 3;
/** Breite des Rasters. Alle Pfeile müssen mit der Spitze im Raster bleiben (sonst werden sie gekürzt und „gleich lang“ stimmt nicht mehr). */
const BREITE = 14;
interface Geo { xa: number; xb: number; L: number; breite?: number }
const geo = (xa: number, L: number): Geo => ({ xa, xb: BREITE - xa, L });
/** Abstoßung: Spitze links mindestens 0,5 vom Rand. Anziehung in Stufe 2: Die Spitzen von F_A und dem gezeichneten F_B berühren sich höchstens. */
const GEOS: Geo[] = [geo(3.5, 2), geo(4, 2), geo(4.5, 2), geo(4, 2.5)];
const kugelName = (e: number) => (e > 0 ? "−" : "+");
const szeneZwei = (g: Geo, ea: number, eb: number, pfeile?: PfeilAnzeige[], punkte = false): KraftSzene => ({
  breite: g.breite ?? BREITE, hoehe: 6, masstab: { je: 0, einheit: "" }, snap: 0.5,
  koerper: [{ art: "kugel", x: g.xa, y: Y, b: 2 * KR, name: kugelName(ea) }, { art: "kugel", x: g.xb, y: Y, b: 2 * KR, name: kugelName(eb) }],
  ...(pfeile ? { pfeile } : {}), ...(punkte ? { punkte: [[g.xb - KR, Y], [g.xb + KR, Y]] } : {}),
});
/** gezeigter Pfeil am Rand der Kugel (damit das Ladungszeichen in der Kugel sichtbar bleibt) */
const randPfeil = (name: string, x: number, dx: number, farbe: 1 | 2, koerper: number): PfeilAnzeige => ({ name, von: [x + Math.sign(dx) * KR, Y], dx, dy: 0, farbe, koerper });
/** Kräfte auf A und B; anziehen: aufeinander zu, sonst voneinander weg */
const paarPfeile = (g: Geo, anziehen: boolean): PfeilAnzeige[] => [
  randPfeil("F_A", g.xa, anziehen ? g.L : -g.L, 1, 0),
  randPfeil("F_B", g.xb, anziehen ? -g.L : g.L, 2, 1),
];
const kraftKarte = (g: Geo, ea: number, eb: number, pfeile: PfeilAnzeige[]): Content => ({ t: "kraftpfeile", szene: szeneZwei(g, ea, eb, pfeile) });
const zeichenWort = (e: number) => (e > 0 ? "negativ" : "positiv");

const KRAFT_ORTE = [
  "Zwei kleine Kugeln stehen nebeneinander.", "Zwei geladene Kugeln sind einander genähert.",
  "Zwei kleine Kugeln stehen im Abstand voneinander.",
  "Zwei leichte Styroporkugeln stehen nebeneinander.", "Zwei geladene Kugeln stehen auf isolierenden Füßen.",
];
/** Stufe 1: Das Bild zeigt den Ort, der Kasten nennt nur die Ladung; die Kugelart sorgt für Abwechslung */
const KUGEL_ARTEN: [string, string][] = [["Kugel", "Kugeln"], ["Papierkugel", "Papierkugeln"], ["Styroporkugel", "Styroporkugeln"], ["Korkkugel", "Korkkugeln"], ["Kunststoffkugel", "Kunststoffkugeln"]];
const PFEIL_ERKL = "Die Kraft zeigt zum anderen Körper hin (Anziehung) oder von ihm weg (Abstoßung).";

function ladungKraftpfeile(level: Level, rng: Rng): Gen {
  const ort = pick(rng, KRAFT_ORTE);
  const g0 = pick(rng, GEOS);
  const ea = pick(rng, [-1, 1]), eb = pick(rng, [-1, 1]);
  const anziehen = ea !== eb;
  const [kug, kugeln] = pick(rng, KUGEL_ARTEN);
  const info = ea === eb ? `Beide ${kugeln} sind ${zeichenWort(ea)} geladen.` : `Die linke ${kug} ist ${zeichenWort(ea)} geladen, die rechte ${zeichenWort(eb)}.`;
  if (level === 1) {
    // beide Pfeile sind gleichzeitig zu sehen: bei Anziehung dürfen sie sich nicht überdecken
    // breiteres Bild, lange Pfeile mit großen Spitzen: aufeinander zu bleibt zwischen den Spitzen ein Spalt, voneinander weg bleiben die Spitzen im Raster
    const g: Geo = { xa: 4, xb: 12, L: 2.5, breite: 16 };
    const richtig = kraftKarte(g, ea, eb, paarPfeile(g, anziehen));
    const gegenteil = kraftKarte(g, ea, eb, paarPfeile(g, !anziehen));
    const beideRechts = kraftKarte(g, ea, eb, [randPfeil("F_A", g.xa, g.L, 1, 0), randPfeil("F_B", g.xb, g.L, 2, 1)]);
    const beideLinks = kraftKarte(g, ea, eb, [randPfeil("F_A", g.xa, -g.L, 1, 0), randPfeil("F_B", g.xb, -g.L, 2, 1)]);
    const falsche: Gr[] = [
      { text: anziehen ? "Die Pfeile zeigen voneinander weg." : "Die Pfeile zeigen aufeinander zu.", grund: anziehen ? "Die Kugeln sind ungleichnamig geladen und ziehen sich an. Die Pfeile müssen also aufeinander zu zeigen." : "Die Kugeln sind gleichnamig geladen und stoßen sich ab. Die Pfeile müssen also voneinander weg zeigen.", code: "ladung.kraft-richtung-vertauscht", tag: "Richtung vertauscht" },
      { text: "Beide Pfeile zeigen nach rechts.", grund: "Die beiden Kräfte zeigen entgegengesetzt. Sie zeigen nie in dieselbe Richtung.", code: "ladung.kraft-gleiche-richtung", tag: "gleiche Richtung" },
      { text: "Beide Pfeile zeigen nach links.", grund: "Die beiden Kräfte zeigen entgegengesetzt. Sie zeigen nie in dieselbe Richtung.", code: "ladung.kraft-gleiche-richtung", tag: "gleiche Richtung" },
    ];
    const frage = step("Welche Zeichnung zeigt die Kräfte auf die beiden Kugeln richtig?",
      [waehle(rng, anziehen ? "Die Pfeile zeigen aufeinander zu." : "Die Pfeile zeigen voneinander weg.", falsche, [richtig, gegenteil, beideRechts, beideLinks])],
      "Ziehen sich die Kugeln an oder stoßen sie sich ab? Dann weißt du, wohin jede Kraft zeigt.", `${PFEIL_ERKL} Hier ${anziehen ? "ziehen sich die Kugeln an, die Pfeile zeigen aufeinander zu" : "stoßen sich die Kugeln ab, die Pfeile zeigen voneinander weg"}.`);
    // nur die Ladung im Kasten „Worum es geht“ (den Ort zeigt das Bild), die Frage bleibt kurz
    return aufgabe(info, [frage], `kraft 1 ${kug} ${ea},${eb} ${g.xa},${g.L}`);
  }
  if (level === 2) {
    const g = g0;
    const p = paarPfeile(g, anziehen);
    const ziel: PfeilZiel = { name: "F_B", von: [g.xb, Y], dx: p[1]!.dx, dy: 0 };
    const gleiche: PfeilFehler = { pfeil: 0, dx: p[0]!.dx, dy: 0, message: "Die zweite Kraft zeigt in dieselbe Richtung wie die erste. Kraft und Gegenkraft zeigen aber entgegengesetzt. Zieht die linke Kugel die rechte an, zieht auch die rechte die linke an. Beim Abstoßen ist es genauso.", tag: "gleiche Richtung" };
    const gap: KraftGap = { gap: "kraftpfeile", modus: "zeichnen", ziele: [ziel], fehler: [gleiche], tolWinkel: 12, tolLaenge: 0.2, tolAngriff: 2.2 };
    const s1 = step(`Zeichne ${vektorMath("F_B")} auf die rechte Kugel.`,
      [{ t: "kraftpfeile", szene: szeneZwei(g, ea, eb, [p[0]!]), draw: gap }],
      "Auch die rechte Kugel wird angezogen oder abgestoßen. Wie lang ist der Pfeil im Vergleich zum ersten?", "F_B zeigt entgegengesetzt zu F_A.");
    const f2 = pick(rng, [
      { frage: "Was gilt für die beiden Kräfte zwischen den Kugeln?", richtig: "Beide Kräfte sind gleich groß, auch wenn eine Kugel stärker geladen ist.", falsch: [{ text: "Die stärker geladene Kugel übt eine größere Kraft aus.", grund: "Kraft und Gegenkraft sind immer gleich groß. Die Kugeln wirken aufeinander, und beide Kräfte haben denselben Betrag.", code: "ladung.gegenkraft-ungleich", tag: "Kräfte ungleich" }, { text: "Nur eine der beiden Kugeln wird von einer Kraft getroffen.", grund: "Beide Kugeln erfahren eine Kraft: Es ist eine Wechselwirkung.", code: "ladung.gegenkraft-fehlt", tag: "Gegenkraft fehlt" }] },
      { frage: "Die beiden Kräfte sind gleich lang gezeichnet. Warum?", richtig: "Kraft und Gegenkraft sind immer gleich groß.", falsch: [{ text: "Weil beide Kugeln gleich schwer sind.", grund: "Die Kräfte wären auch bei verschieden schweren Kugeln gleich groß.", code: "ladung.gegenkraft-ungleich", tag: "Kräfte ungleich" }, { text: "Weil nur eine Kugel geladen ist.", grund: "Hier sind beide Kugeln geladen. Auch dann sind beide Kräfte gleich groß.", code: "ladung.gegenkraft-fehlt", tag: "Gegenkraft fehlt" }] },
      // Übertragung: Die Richtung der Kraft steht nach Schritt 1 schon im Bild, deshalb wird hier nach einer neuen Lage gefragt
      { frage: "Die rechte Kugel bekommt die entgegengesetzte Ladung. Was ändert sich an der Kraft auf sie?", richtig: "Sie zeigt dann in die andere Richtung.", falsch: [{ text: "Sie wird länger, zeigt aber in dieselbe Richtung.", grund: "Die Länge bleibt gleich. Aus Anziehung wird Abstoßung und umgekehrt, die Richtung wechselt.", code: "ladung.kraft-richtung-vertauscht", tag: "Richtung bleibt" }, { text: "Nichts, die Ladung spielt dafür keine Rolle.", grund: "Die Ladungsart entscheidet, ob die Kugeln sich anziehen oder abstoßen.", code: "ladung.keine-wirkung", tag: "keine Wirkung" }], hint: "Was passiert, wenn aus ungleichnamig gleichnamig wird?", weg: "Aus Anziehung wird Abstoßung und umgekehrt. Die Länge bleibt gleich." },
    ]) as Fr & { hint?: string; weg?: string };
    return aufgabe(null, [s1, step(f2.frage, [waehle(rng, f2.richtig, f2.falsch)], f2.hint ?? "Zwei Körper wirken aufeinander.", f2.weg ?? "Wechselwirkung: Die Kräfte sind gleich groß und zeigen entgegengesetzt.")], `kraft 2 ${ort} ${ea},${eb} ${g.xa},${g.L} ${f2.frage}`);
  }
  // Stufe 3: drei Körper auf einer Linie, gleich stark geladen, gleiche Abstände
  const ex = [pick(rng, [-1, 1]), pick(rng, [-1, 1]), pick(rng, [-1, 1])];
  // Raster 14 breit; die Pfeile eines Paares (Schritt 2) liegen in einer Zeile und dürfen sich nicht überdecken, alle Spitzen bleiben im Raster
  const xs = pick(rng, [[2.5, 7, 11.5], [3, 7, 11]]);
  const L3 = 2;
  const szene = (pfeile?: PfeilAnzeige[], punkte = false): KraftSzene => ({
    breite: BREITE, hoehe: 6, masstab: { je: 0, einheit: "" }, snap: 0.5,
    koerper: xs.map((x, i) => ({ art: "kugel" as const, x, y: Y, b: 2 * KR, name: `${"ABC"[i]} ${kugelName(ex[i]!)}` })),
    ...(pfeile ? { pfeile } : {}), ...(punkte ? { punkte: [[xs[1]! - KR, Y], [xs[1]! + KR, Y]] as [number, number][] } : {}),
  });
  /** x-Richtung der Kraft, die Körper v auf Körper n ausübt */
  const richtungAuf = (v: number, n: number): number => (ex[v] !== ex[n] ? 1 : -1) * Math.sign(xs[v]! - xs[n]!);
  // Beide Pfeile beginnen leicht versetzt (fest), sonst läge bei gleicher Richtung der zweite genau auf dem ersten
  const ziele: PfeilZiel[] = [{ name: "F_AB", von: [xs[1]!, Y + 1.5], dx: richtungAuf(0, 1) * L3, dy: 0, fest: true }, { name: "F_CB", von: [xs[1]!, Y - 1.5], dx: richtungAuf(2, 1) * L3, dy: 0, fest: true }];
  const gap: KraftGap = { gap: "kraftpfeile", modus: "zeichnen", ziele, tolWinkel: 12, tolLaenge: 0.2, tolAngriff: 2.2 };
  const gleichRichtung = ziele[0]!.dx === ziele[1]!.dx;
  const s1 = step(`Drei gleich stark geladene Kugeln stehen in einer Reihe. Zeichne die Kräfte von A und von C auf Kugel B. ${vektorMath("F_AB")} ist die Kraft von A auf B.`,
    [{ t: "kraftpfeile", szene: szene(), draw: gap }],
    "Prüfe zuerst: Ziehen A und B sich an oder stoßen sie sich ab? Dann dasselbe für C und B.", gleichRichtung ? "Beide Kräfte auf B zeigen in dieselbe Richtung: Sie verstärken sich." : "Die beiden Kräfte auf B sind gleich groß und zeigen entgegengesetzt: B bleibt in Ruhe.");
  // zweiter Schritt: Wechselwirkungspaar finden (oben das Paar A und B, unten das Paar B und C)
  const vonNach = (v: number, n: number) => ({ name: `F_${"ABC"[v]}${"ABC"[n]}`, koerper: n, dx: richtungAuf(v, n) * L3, dy: 0, von: [xs[n]!, Y + (v + n === 1 ? 1.6 : -1.6)] as [number, number] });
  const alle = [vonNach(0, 1), vonNach(1, 0), vonNach(2, 1), vonNach(1, 2)];
  const oben = rng() < 0.5;
  const richtig = oben ? [0, 1] : [2, 3];
  const pfeile: PfeilAnzeige[] = alle.map((a, i) => ({ name: a.name, von: a.von, dx: a.dx, dy: 0, farbe: ([1, 2, 1, 2] as const)[i]!, koerper: a.koerper }));
  const s2 = step(`Hier siehst du die Kräfte zwischen benachbarten Kugeln. Tippe die zwei Pfeile an, die das Wechselwirkungspaar zwischen ${oben ? "A und B" : "B und C"} bilden.`,
    [{ t: "kraftpfeile", szene: szene(pfeile), draw: { gap: "kraftpfeile", modus: "waehlen", waehlen: { art: "wechselwirkung", pfeile: alle.map((a) => ({ name: a.name, koerper: a.koerper, dx: a.dx, dy: a.dy })), richtig } } }],
    "Suche die zwei Pfeile, die zwischen denselben zwei Kugeln wirken, aber an verschiedenen Kugeln angreifen.", `Die Kraft von ${oben ? "A auf B" : "B auf C"} und die von ${oben ? "B auf A" : "C auf B"} bilden ein Paar.`);
  return aufgabe(null, [s1, s2], `kraft 3 ${ex.join(",")} ${xs.join(",")} ${L3} ${richtig[0]}`);
}
export const ladungKraftpfeileBlock: BlockDef = block("ladung-kraftpfeile", ladungKraftpfeile);

// ---------------------------------------------------------------------------
// ladung-elektronen: Aufladen als Elektronenübertrag

const ELEKTRONEN_FRAGEN: Fr[] = [
  { frage: "Wann ist ein Körper negativ geladen?", richtig: "Wenn er zu viele Elektronen hat.", falsch: [{ text: "Wenn ihm Elektronen fehlen.", grund: "Fehlen Elektronen, ist der Körper positiv geladen.", code: "ladung.positiv-dazu", tag: "Vorzeichen vertauscht" }, { text: "Wenn er keine Elektronen hat.", grund: "Ein ungeladener Körper hat genauso viele Elektronen wie positive Ladungen. Negativ ist er mit Elektronenüberschuss.", code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" }], hint: "Elektronen sind negativ.", erklaerung: "Zu viele Elektronen bedeuten mehr negative als positive Ladungen: Der Körper ist negativ geladen." },
  { frage: "Wann ist ein Körper positiv geladen?", richtig: "Wenn ihm Elektronen fehlen (Elektronenmangel).", falsch: [{ text: "Wenn er zu viele Elektronen hat.", grund: "Zu viele Elektronen heißt negativ geladen.", code: "ladung.negativ-fehlt", tag: "Vorzeichen vertauscht" }, { text: "Wenn er zusätzliche positive Ladungen aufnimmt.", grund: "Die positiven Ladungen bleiben im Körper. Positiv wird ein Körper, wenn er Elektronen abgibt.", code: "ladung.protonen-wandern", tag: "positive wandern" }], hint: "Was bleibt übrig, wenn Elektronen fehlen?", erklaerung: "Bei Elektronenmangel überwiegen die positiven Ladungen: Der Körper ist positiv geladen." },
  { frage: "Ein Körper hat gleich viele positive und negative Ladungen. Wie ist er geladen?", richtig: "Er ist ungeladen (neutral).", falsch: [{ text: "Er ist negativ geladen.", grund: "Negativ ist er nur bei Elektronenüberschuss.", code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" }, { text: "Er ist positiv geladen.", grund: "Positiv ist er nur bei Elektronenmangel.", code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" }], hint: "Zähle Plus- und Minuszeichen.", erklaerung: "Sind beide Ladungen gleich oft vorhanden, heben sie sich auf: Der Körper ist neutral." },
  { frage: "Welche Ladungen können beim Reiben von einem Körper zum anderen wandern?", richtig: "Nur die negativen Elektronen.", falsch: [{ text: "Nur die positiven Ladungen.", grund: "Die positiven Ladungen sitzen fest im Körper. Nur Elektronen sind beweglich.", code: "ladung.protonen-wandern", tag: "positive wandern" }, { text: "Beide, positive und negative.", grund: "Nur die Elektronen wandern. Die positiven Ladungen bleiben im Körper.", code: "ladung.protonen-wandern", tag: "positive wandern" }], hint: "Welche Ladung ist beweglich?", erklaerung: "Elektronen sind beweglich, die positiven Ladungen bleiben im Körper." },
];

/** Fragen nach einem Körper mit einem Elektron mehr oder weniger (statt Wiederholung von „gleich viele: neutral“) */
const EIN_ZEICHEN_MEHR: Fr[] = [
  { frage: "Ein Körper hat ein Elektron mehr als positive Ladungen. Wie ist er geladen?", richtig: "Er ist negativ geladen.", falsch: [{ text: "Er ist positiv geladen.", grund: "Ein Elektron mehr heißt ein Minuszeichen mehr. Das ist negativ.", code: "ladung.positiv-dazu", tag: "Vorzeichen vertauscht" }, { text: "Er ist ungeladen (neutral).", grund: "Neutral wäre er nur bei gleich vielen positiven und negativen Ladungen.", code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" }], hint: "Welches Zeichen gibt es dann einmal mehr?", erklaerung: "Ein Elektron mehr bedeutet ein Minuszeichen mehr: Der Körper ist negativ geladen." },
  { frage: "Einem Körper fehlt ein Elektron. Wie ist er geladen?", richtig: "Er ist positiv geladen.", falsch: [{ text: "Er ist negativ geladen.", grund: "Fehlt ein Elektron, gibt es ein Minuszeichen weniger. Das ist positiv.", code: "ladung.negativ-fehlt", tag: "Vorzeichen vertauscht" }, { text: "Er ist ungeladen (neutral).", grund: "Neutral wäre er nur bei gleich vielen positiven und negativen Ladungen.", code: "ladung.neutral-verwechselt", tag: "neutral verwechselt" }], hint: "Welches Zeichen gibt es dann einmal mehr?", erklaerung: "Fehlt ein Elektron, überwiegen die Pluszeichen: Der Körper ist positiv geladen." },
];

function elektronenWahl(rng: Rng, n: number, mitNeutral: boolean): { art: LadungArt; e: number }[] {
  const arten = sample(rng, KOERPER_ARTEN, n);
  const werte = [-4, -3, -2, -1, 1, 2, 3, 4];
  return arten.map((art, i) => ({ art, e: mitNeutral && i === 0 && rng() < 0.7 ? 0 : pick(rng, werte) }));
}

function ladungElektronen(level: Level, rng: Rng): Gen {
  if (level === 1) {
    const k = elektronenWahl(rng, pick(rng, [2, 3]), true);
    const s1 = step("Welche Ladung hat jeder Körper?", [ladungGap({ modus: "zeichen", koerper: k.map((x) => koerper(x.art, x.e)), anzeige: "zeichen" })],
      "Welche Zeichen gibt es mehr?", "Zähle bei jedem Körper die Plus- und die Minuszeichen und vergleiche.");
    // Schritt 1 hat „gleich viele Zeichen: neutral“ schon abgefragt, Schritt 2 fragt Neues
    const neu = ELEKTRONEN_FRAGEN.filter((f) => !f.frage.startsWith("Ein Körper hat gleich viele"));
    return aufgabe(null, [s1, frageSchritt(rng, pick(rng, [...neu, ...EIN_ZEICHEN_MEHR]))], `elektronen 1 ${k.map((x) => `${x.art}${x.e}`).join(",")}`);
  }
  if (level === 2) {
    const paar = pick(rng, REIBPAARE);
    const nehmerIdx = (1 - paar.abgeber) as 0 | 1;
    const geberIdx = paar.abgeber;
    const art = [paar.a, paar.b];
    const ziel = pick(rng, [{ koerper: nehmerIdx, vorz: 1 }, { koerper: geberIdx, vorz: -1 }]);
    const n = pick(rng, [2, 3, 4, 5]);
    const gap = { modus: "reiben" as const, koerper: [koerper(paar.a, 0), koerper(paar.b, 0)], abgeber: paar.abgeber, anzeige: "zeichen" as const, ziel: { koerper: ziel.koerper, e: ziel.vorz * n }, richtungWaehlen: true };
    const s1 = step(`${pick(rng, ["Reibe", "Reibe jetzt"])}, bis ${elektronenWort(n)} von einem Körper zum anderen gewandert sind.`,
      [ladungGap(gap)], "Mit jedem Reiben wandert ein Elektron weiter. Zähle mit.", `Du musst ${n}-mal reiben: Mit jedem Reiben wandert ein Elektron.`);
    const ende = eNach({ gap: "ladung", ...gap }, zielStriche({ gap: "ladung", ...gap }));
    const s2 = step("Welche Ladung haben die Körper nach dem Reiben?", [ladungGap({ modus: "zeichen", koerper: ende.slice(0, 2).map((e, i) => koerper(art[i]!, e)), anzeige: "zeichen" })],
      "Wer hat Elektronen aufgenommen, wer abgegeben? Was bedeutet das für die Ladung?", `Der Körper mit Elektronenüberschuss ist negativ, der mit Elektronenmangel positiv.`);
    return aufgabe(null, [s1, s2], `elektronen 2 ${paar.a} ${ziel.koerper} ${ziel.vorz * n}`);
  }
  // Stufe 3: Gesamtladung bleibt gleich
  const paar = pick(rng, REIBPAARE);
  const nehmerIdx = (1 - paar.abgeber) as 0 | 1;
  const n = pick(rng, [2, 3, 4, 5]);
  const start0 = pick(rng, [0, 0, 1, 2]) * pick(rng, [-1, 1]);
  const start1 = pick(rng, [0, 0, 1]) * pick(rng, [-1, 1]);
  const ks = [koerper(paar.a, start0), koerper(paar.b, start1)];
  const ziele = nehmerIdx;
  const e0 = ks.map((k) => k.e);
  const gap = { modus: "reiben" as const, koerper: ks, abgeber: paar.abgeber, anzeige: "zeichen" as const, ziel: { koerper: ziele, e: e0[ziele]! + n } };
  const geberI = paar.abgeber;
  const sumVorher = e0[0]! + e0[1]!;
  const art = [paar.a, paar.b];
  const Ng = WORT[art[geberI]!];
  // Die Ausgangslage zeigt das Bild (gestrichelte Kreise, Zeichen); der Satz nennt nur den Auftrag
  const s1 = step(`Reibe die beiden aneinander, bis ${WORT[art[ziele]!].nom} ${e0[ziele]! + n === 0 ? `ungeladen ${verb(art[ziele]!, "ist", "sind")}` : `${zielWort(e0[ziele]! + n)} ${verb(art[ziele]!, "hat", "haben")}`}.`,
    [ladungGap(gap)], "Mit jedem Reiben wandert ein Elektron. Vergleiche, wie viele Elektronen am Ende dastehen sollen, mit denen am Anfang.", "Jedes Reiben bringt ein Elektron. Rechne: Elektronen am Ziel minus Elektronen am Anfang.");
  // Ladung des Gebers danach (Schritt 1 fragt die Zahl der Striche, hier folgt etwas Neues)
  const eGeber = e0[geberI]! - n;
  const geberWort = eGeber > 0 ? "negativ" : eGeber < 0 ? "positiv" : "ungeladen";
  const nachher = eGeber === 0 ? `${verb(art[geberI]!, "hat", "haben")} genauso viele Elektronen wie vorher positive Ladungen` : `${verb(art[geberI]!, "hat", "haben")} ${zielWort(eGeber)}`;
  const grundGeber = (w: string) => `${gross(Ng.nom)} ${nachher}. Das heißt: ${w}.`;
  const s2 = step(`Welche Ladung ${verb(art[geberI]!, "hat", "haben")} ${Ng.nom} nach dem Reiben?`, [waehle(rng, `${gross(geberWort)}.`,
    (["negativ", "positiv", "ungeladen"] as const).filter((w) => w !== geberWort).map((w) => ({ text: `${gross(w)}.`, grund: grundGeber(geberWort), code: w === "ungeladen" ? "ladung.neutral-verwechselt" : "ladung.positiv-dazu", tag: w })))],
    `${gross(Ng.nom)} ${verb(art[geberI]!, "hat", "haben")} ${n} Elektronen abgegeben. Wie war die Ladung vorher, und was folgt daraus?`, `${gross(Ng.nom)} ${nachher}. Also: ${geberWort}.`);
  const gesamt = step("Was gilt für die Gesamtladung beider Körper nach dem Reiben?", [waehle(rng, sumVorher === 0 ? "Sie ist gleich geblieben: insgesamt ungeladen." : `Sie ist gleich geblieben: insgesamt ${zielWort(sumVorher)}.`, [
    { text: "Sie ist größer geworden, weil Ladung entstanden ist.", grund: "Es entsteht keine Ladung. Elektronen wandern nur von einem Körper zum anderen.", code: "ladung.ladung-entsteht", tag: "Ladung entsteht" },
    { text: "Sie ist kleiner geworden, weil Elektronen verschwunden sind.", grund: "Kein Elektron verschwindet. Was der eine abgibt, nimmt der andere auf.", code: "ladung.gesamt-nicht-gleich", tag: "Elektronen verschwunden" },
    { text: "Beide Körper sind jetzt negativ geladen.", grund: `Ein Körper hat Elektronen abgegeben. ${gross(Ng.nom)} ${nachher}. Die Gesamtladung bleibt gleich.`, code: "ladung.gesamt-nicht-gleich", tag: "beide negativ" },
  ])], "Vergleiche die Gesamtladung vorher und nachher.", "Die Gesamtladung bleibt beim Reiben gleich: Was der eine abgibt, nimmt der andere auf.");
  return aufgabe(null, [s1, s2, gesamt], `elektronen 3 ${paar.a} ${start0},${start1},${n}`);
}
export const ladungElektronenBlock: BlockDef = block("ladung-elektronen", ladungElektronen);

export const phy7LadungAbloecke: BlockDef[] = [ladungReibenBlock, ladungArtenBlock, ladungKraftpfeileBlock, ladungElektronenBlock];
