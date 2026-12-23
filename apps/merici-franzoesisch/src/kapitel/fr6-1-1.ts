// Unterkapitel fr6-1-1: Bestimmter und unbestimmter Artikel (le, la, l’, les, un, une, des), Genus, Elision.
import type { AufgabeZ } from "@app/src/content/sprache/aufgaben";
import { auswahl, drei, koerbe, wort, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";
import { beginntMitVokal, eintrag, fehleingaben, kopf } from "./hilfen";

const ORT = "fr6-1-1";

interface Nomen { fr: string; de: string; g: "m" | "f" }
const n = (fr: string, de: string, g: "m" | "f"): Nomen => ({ fr, de, g });

// Nur Wörter mit eindeutigem Geschlecht, regelmäßiger Mehrzahl auf -s und ohne gehauchtes h.
const MASK: readonly Nomen[] = [
  n("chien", "Hund", "m"), n("chat", "Katze", "m"), n("livre", "Buch", "m"), n("stylo", "Stift", "m"), n("cahier", "Heft", "m"),
  n("crayon", "Bleistift", "m"), n("sac", "Tasche", "m"), n("frère", "Bruder", "m"), n("père", "Vater", "m"), n("jardin", "Garten", "m"),
  n("parc", "Park", "m"), n("ballon", "Ball", "m"), n("vélo", "Fahrrad", "m"), n("lit", "Bett", "m"), n("lapin", "Kaninchen", "m"),
  n("poisson", "Fisch", "m"), n("garçon", "Junge", "m"), n("copain", "Freund", "m"), n("cousin", "Cousin", "m"), n("film", "Film", "m"),
  n("train", "Zug", "m"), n("village", "Dorf", "m"), n("pont", "Brücke", "m"), n("cartable", "Schulranzen", "m"), n("dessin", "Zeichnung", "m"),
];
const FEM: readonly Nomen[] = [
  n("maison", "Haus", "f"), n("table", "Tisch", "f"), n("chaise", "Stuhl", "f"), n("fille", "Mädchen", "f"), n("mère", "Mutter", "f"),
  n("classe", "Klasse", "f"), n("gomme", "Radiergummi", "f"), n("règle", "Lineal", "f"), n("trousse", "Federmäppchen", "f"), n("chambre", "Zimmer", "f"),
  n("voiture", "Auto", "f"), n("ville", "Stadt", "f"), n("porte", "Tür", "f"), n("fenêtre", "Fenster", "f"), n("pomme", "Apfel", "f"),
  n("fleur", "Blume", "f"), n("banane", "Banane", "f"), n("copine", "Freundin", "f"), n("cousine", "Cousine", "f"), n("tante", "Tante", "f"),
  n("cantine", "Mensa", "f"), n("rue", "Straße", "f"), n("piscine", "Schwimmbad", "f"), n("tortue", "Schildkröte", "f"), n("boulangerie", "Bäckerei", "f"),
];
const MASK_V: readonly Nomen[] = [
  n("ami", "Freund", "m"), n("arbre", "Baum", "m"), n("ordinateur", "Computer", "m"), n("âne", "Esel", "m"), n("escalier", "Treppe", "m"),
  n("avion", "Flugzeug", "m"), n("appartement", "Wohnung", "m"), n("anniversaire", "Geburtstag", "m"), n("éléphant", "Elefant", "m"),
  n("oncle", "Onkel", "m"), n("hôtel", "Hotel", "m"), n("homme", "Mann", "m"),
];
const FEM_V: readonly Nomen[] = [
  n("école", "Schule", "f"), n("amie", "Freundin", "f"), n("armoire", "Schrank", "f"), n("orange", "Orange", "f"), n("île", "Insel", "f"),
  n("horloge", "Wanduhr", "f"), n("histoire", "Geschichte", "f"), n("église", "Kirche", "f"), n("image", "Bild", "f"), n("assiette", "Teller", "f"),
  n("affiche", "Poster", "f"), n("étoile", "Stern", "f"), n("oreille", "Ohr", "f"), n("adresse", "Adresse", "f"), n("abeille", "Biene", "f"),
];
const KONS = [...MASK, ...FEM];
const VOK = [...MASK_V, ...FEM_V];
const ALLE = [...KONS, ...VOK];

const genusWort = (g: "m" | "f") => (g === "m" ? "männlich" : "weiblich");

// ---------------------------------------------------------------- S: bestimmten Artikel wählen

type Art = "le" | "la" | "l’" | "les";

/** Wortgruppen mit Begleiter davor: der Artikel richtet sich nach dem Wort direkt hinter ihm */
const GRUPPEN: Readonly<Record<Art, readonly (readonly [string, string])[]>> = {
  "le": [["petit ami", "ami"], ["grand arbre", "arbre"], ["petit hôtel", "hôtel"], ["grand escalier", "escalier"], ["petit appartement", "appartement"], ["petit avion", "avion"], ["joli arbre", "arbre"], ["grand éléphant", "éléphant"], ["petit âne", "âne"], ["grand ordinateur", "ordinateur"], ["grand hôpital", "hôpital"]],
  "la": [["petite école", "école"], ["grande armoire", "armoire"], ["jolie image", "image"], ["grande église", "église"], ["petite île", "île"], ["grande horloge", "horloge"], ["petite histoire", "histoire"], ["jolie étoile", "étoile"], ["grosse orange", "orange"], ["petite abeille", "abeille"], ["grande affiche", "affiche"]],
  "l’": [["autre chien", "chien"], ["autre maison", "maison"], ["autre livre", "livre"], ["autre table", "table"], ["autre classe", "classe"], ["autre garçon", "garçon"], ["autre fille", "fille"], ["autre stylo", "stylo"], ["autre chaise", "chaise"], ["autre sac", "sac"], ["autre jardin", "jardin"]],
  "les": [["petits amis", "amis"], ["grands arbres", "arbres"], ["petites écoles", "écoles"], ["autres chiens", "chiens"], ["autres maisons", "maisons"], ["jolies images", "images"], ["petits lapins", "lapins"], ["grandes fenêtres", "fenêtres"], ["autres livres", "livres"], ["petites filles", "filles"], ["grands hôtels", "hôtels"]],
};

interface Fall { wort: string; art: Art; basis: Nomen | null; gruppe: boolean }

function ziehFall(rng: Zufall, stufe: 1 | 2 | 3): Fall {
  if (stufe === 3) {
    const art = rng.pick(["le", "la", "l’", "les"] as const);
    return { wort: rng.pick(GRUPPEN[art])[0], art, basis: null, gruppe: true };
  }
  const art = rng.pick(stufe === 1 ? (["le", "la", "l’"] as const) : (["le", "la", "l’", "les"] as const));
  const basis = rng.pick(art === "le" ? MASK : art === "la" ? FEM : art === "l’" ? VOK : ALLE);
  return { wort: art === "les" ? `${basis.fr}s` : basis.fr, art, basis, gruppe: false };
}

function hinweisArtikel(f: Fall, gewaehlt: Art): OptionEntwurf {
  const w = f.wort;
  const erstes = w.split(" ")[0];
  const o = (fehlercode: string, hinweis: string): OptionEntwurf => ({ text: gewaehlt, fehlercode, hinweis });
  if (f.art === "les") return o("mehrzahl-uebersehen", `Schau auf das Ende von „${w}“. Ist hier eine Sache gemeint oder mehrere?`);
  if (gewaehlt === "les") return o("einzahl-als-mehrzahl", `„${w}“ hat kein Mehrzahl-s am Ende. Such einen Artikel für die Einzahl.`);
  if (f.art === "l’") return o("elision-fehlt", `Schau dir den ersten Buchstaben von „${erstes}“ an. Was passiert mit dem Artikel, wenn so ein Laut folgt?`);
  if (gewaehlt === "l’") {
    return o("elision-zu-viel", f.gruppe
      ? `Direkt hinter dem Artikel steht „${erstes}“, und dieses Wort beginnt mit einem Mitlaut. Den Apostroph brauchst du nur vor Selbstlaut oder stummem h.`
      : `„${w}“ beginnt mit einem Mitlaut. Den Apostroph brauchst du nur vor Selbstlaut oder stummem h.`);
  }
  return o("genus-verwechselt", `Prüfe, ob „${f.gruppe ? w.split(" ")[1] : w}“ männlich oder weiblich ist. Das deutsche Wort hilft dabei nicht.`);
}

function artikelWaehlen(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const f = ziehFall(rng, stufe);
  const erstes = f.wort.split(" ")[0];
  const moegliche: readonly Art[] = stufe === 1 ? ["le", "la", "l’"] : ["le", "la", "l’", "les"];
  const nomen = f.basis ? f.basis.fr : f.wort.split(" ")[1];
  const genus = f.basis?.g ?? (FEM.some((x) => x.fr === nomen || `${x.fr}s` === nomen) || FEM_V.some((x) => x.fr === nomen || `${x.fr}s` === nomen) ? "f" : "m");
  const tipps = f.art === "les"
    ? drei("Schau zuerst, ob etwas einmal oder mehrmals da ist.", `Sieh dir das Ende von „${f.wort}“ an.`, `Das s am Ende zeigt die Mehrzahl. Welcher bestimmte Artikel gehört zur Mehrzahl?`)
    : f.art === "l’"
      ? drei("Achte zuerst darauf, womit das Wort hinter der Lücke beginnt.", `Sprich „${f.wort}“ laut. Welchen Laut hörst du ganz am Anfang?`, `Vor einem Selbstlaut oder stummen h verliert der Artikel seinen Vokal. Wie schreibt man das bei „${erstes}“?`)
      : drei("Achte auf den Anfangsbuchstaben und auf das Geschlecht des Nomens.", `„${erstes}“ beginnt mit einem Mitlaut. Ist „${nomen}“ männlich oder weiblich?`, `„${nomen}“ ist ${genusWort(genus)}. Welcher bestimmte Artikel steht in der Einzahl bei ${genus === "m" ? "männlichen" : "weiblichen"} Wörtern?`);
  const regel = f.art === "les"
    ? "In der Mehrzahl heißt der bestimmte Artikel immer les, für männliche und weibliche Wörter."
    : f.art === "l’"
      ? `Vor einem Selbstlaut oder stummen h wird aus le und la ein l’. Deshalb heißt es l’${f.wort}.`
      : `„${nomen}“ ist ${genusWort(genus)} und beginnt mit einem Mitlaut. Deshalb heißt es ${f.art} ${f.wort}.`;
  const k = kopf("fr6-artikel-waehlen", ORT, "Den bestimmten Artikel wählen", seed, {
    auftrag: f.gruppe ? "Vor dem Nomen steht noch ein Wort. Welcher Artikel gehört in die Lücke?" : "Welcher bestimmte Artikel passt in die Lücke?",
    tipps,
    erklaerung: !f.gruppe || f.art === "les"
      ? regel
      : f.art === "l’"
        ? `Ob ein Apostroph nötig ist, entscheidet das Wort direkt hinter dem Artikel. ${regel}`
        : `Ob le oder la, bestimmt das Nomen „${nomen}“ (${genusWort(genus)}), nicht „${erstes}“. Weil „${erstes}“ mit einem Mitlaut beginnt, steht kein Apostroph: ${f.art} ${f.wort}.`,
  });
  const reiz = { art: "text" as const, sprache: "fr" as const, text: `___ ${f.wort}${f.basis ? ` (${f.art === "les" ? "Mehrzahl von " : ""}${f.basis.de})` : ""}` };
  return auswahl(rng, k, f.art, moegliche.filter((a) => a !== f.art).map((a) => hinweisArtikel(f, a)), { reiz });
}

// ---------------------------------------------------------------- Z: Sortierkörbe

function artikelSortieren(seed: number, stufe: 1 | 2 | 3): AufgabeZ {
  const rng = zufall(seed);
  const aus = (liste: readonly Nomen[], anzahl: number) => rng.auswahl(liste, anzahl);
  let namen: string[];
  let karten: { text: string; korb: string; nomen: Nomen }[];
  if (stufe === 1) {
    namen = ["männlich", "weiblich"];
    karten = [...aus(MASK, 3), ...aus(FEM, 3)].map((x) => ({ text: x.fr, korb: genusWort(x.g), nomen: x }));
  } else if (stufe === 2) {
    namen = ["le", "la", "l’"];
    karten = [
      ...aus(MASK, 2).map((x) => ({ text: x.fr, korb: "le", nomen: x })),
      ...aus(FEM, 2).map((x) => ({ text: x.fr, korb: "la", nomen: x })),
      ...aus(VOK, 3).map((x) => ({ text: x.fr, korb: "l’", nomen: x })),
    ];
  } else {
    namen = ["männlich", "weiblich"];
    karten = [...aus(MASK_V, 3), ...aus(FEM_V, 3)].map((x) => ({ text: `l’${x.fr}`, korb: genusWort(x.g), nomen: x }));
  }
  const falsch = karten.flatMap((k) => namen.filter((b) => b !== k.korb).map((b) => {
    if (stufe !== 2) {
      return {
        text: k.text, korb: b, fehlercode: stufe === 3 ? "genus-hinter-apostroph" : "genus-verwechselt",
        hinweis: stufe === 3
          ? `Der Apostroph versteckt das Geschlecht von „${k.text}“. Stell dir das Wort mit dem Artikel für „ein“ vor.`
          : `Überlege noch einmal, welcher Artikel zu „${k.text}“ gehört. Das deutsche Wort hilft dabei nicht.`,
      };
    }
    if (k.korb === "l’") return { text: k.text, korb: b, fehlercode: "elision-fehlt", hinweis: `Schau dir den ersten Buchstaben von „${k.text}“ an. Er verändert den Artikel.` };
    if (b === "l’") return { text: k.text, korb: b, fehlercode: "elision-zu-viel", hinweis: `„${k.text}“ beginnt mit einem Mitlaut. Ein Apostroph passt hier nicht.` };
    return { text: k.text, korb: b, fehlercode: "genus-verwechselt", hinweis: `Prüfe, ob „${k.text}“ männlich oder weiblich ist.` };
  }));
  const beispiel = karten.find((k) => k.korb === namen[0]) ?? karten[0];
  const [a, b] = rng.auswahl(karten, 2);
  const texte = stufe === 1
    ? {
        auftrag: "Männlich oder weiblich? Sortiere die Wörter.",
        tipps: drei("Denk an den Artikel, mit dem du jedes Wort gelernt hast.", `Sprich die Wörter mit dem Artikel für „ein“ aus, zum Beispiel bei „${a.text}“ und „${b.text}“.`, `Sprich „${beispiel.text}“ erst mit dem männlichen, dann mit dem weiblichen Artikel. Welche Verbindung kennst du schon?`),
        erklaerung: `Jedes französische Nomen ist männlich oder weiblich. Männlich sind hier ${karten.filter((k) => k.nomen.g === "m").map((k) => k.nomen.fr).join(", ")}, weiblich ${karten.filter((k) => k.nomen.g === "f").map((k) => k.nomen.fr).join(", ")}.`,
      }
    : stufe === 2
      ? {
          auftrag: "Welcher bestimmte Artikel gehört zu welchem Wort? Sortiere.",
          tipps: drei("Schau bei jedem Wort zuerst auf den ersten Buchstaben.", `Beginnt „${a.text}“ mit Selbstlaut oder stummem h? Prüfe auch „${b.text}“.`, "Erst alle Wörter mit Selbstlaut oder h am Anfang heraussuchen. Bei den übrigen entscheidet männlich oder weiblich."),
          erklaerung: "Vor Selbstlaut und stummem h steht l’. Sonst steht le bei männlichen und la bei weiblichen Wörtern.",
        }
      : {
          auftrag: "Hinter dem Apostroph: Ist das Wort männlich oder weiblich?",
          tipps: drei("Der Apostroph zeigt das Geschlecht nicht. Du musst es vom Wort selbst wissen.", `Wie sagst du „ein“ oder „eine“ auf Französisch vor „${a.nomen.fr}“?`, `Probiere bei „${b.nomen.fr}“ beide unbestimmten Artikel aus. Welcher klingt richtig?`),
          erklaerung: `l’ steht für le oder la. Männlich sind hier ${karten.filter((k) => k.nomen.g === "m").map((k) => k.nomen.fr).join(", ")}, weiblich ${karten.filter((k) => k.nomen.g === "f").map((k) => k.nomen.fr).join(", ")}.`,
        };
  return koerbe(rng, kopf("fr6-artikel-sortieren", ORT, "Nomen nach Artikeln sortieren", seed, texte), namen, karten, { sprache: "fr", falsch });
}

// ---------------------------------------------------------------- W: Artikel schreiben

function artikelSchreiben(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const x = rng.pick(stufe === 1 ? KONS : ALLE);
  const unbest = x.g === "m" ? "un" : "une";
  const anderes = x.g === "m" ? "une" : "un";
  const genusHinweis = `Prüfe, ob „${x.fr}“ männlich oder weiblich ist. Das deutsche Wort hilft dabei nicht.`;
  const def = beginntMitVokal(x.fr) ? "l’" : x.g === "m" ? "le" : "la";

  if (stufe === 1) {
    const k = kopf("fr6-artikel-unbestimmt", ORT, "Den unbestimmten Artikel schreiben", seed, {
      auftrag: "Schreibe den Artikel für „ein“ oder „eine“ in die Lücke.",
      tipps: drei("Gesucht ist der unbestimmte Artikel in der Einzahl.", `Entscheidend ist, ob „${x.fr}“ im Französischen männlich oder weiblich ist.`, `„${x.fr}“ ist ${genusWort(x.g)}. Welcher unbestimmte Artikel gehört dazu?`),
      erklaerung: `„${x.fr}“ ist ${genusWort(x.g)}. Bei ${x.g === "m" ? "männlichen" : "weiblichen"} Wörtern heißt der unbestimmte Artikel ${unbest}.`,
    });
    return wort(k, "fr", [unbest], {
      reiz: { art: "text", sprache: "fr", text: `___ ${x.fr} (${x.de})` },
      falsch: fehleingaben([unbest], [
        [anderes, "genus-verwechselt", genusHinweis],
        [def, "bestimmt-statt-unbestimmt", "Das ist ein bestimmter Artikel, er heißt „der“ oder „die“. Gesucht ist „ein“ oder „eine“."],
        ["des", "einzahl-als-mehrzahl", `Vor „${x.fr}“ steht nur ein Ding. Gesucht ist ein Artikel für die Einzahl.`],
        ["ein", "deutsches-wort", "Schreibe den französischen Artikel, nicht den deutschen."],
        ["eine", "deutsches-wort", "Schreibe den französischen Artikel, nicht den deutschen."],
      ]),
      hinweis: "Gesucht ist ein kurzer Artikel für die Einzahl. Überlege, ob das Nomen männlich oder weiblich ist.",
    });
  }

  if (stufe === 2) {
    const mehrzahl = rng.int(0, 2) === 0;
    const form = mehrzahl ? `${x.fr}s` : x.fr;
    const gegeben = mehrzahl ? `les ${form}` : def === "l’" ? `l’${form}` : `${def} ${form}`;
    const loesung = mehrzahl ? "des" : unbest;
    const k = kopf("fr6-artikel-unbestimmt", ORT, "Den unbestimmten Artikel schreiben", seed, {
      auftrag: "Aus dem bestimmten wird der unbestimmte Artikel. Was fehlt?",
      tipps: mehrzahl
        ? drei("Schau, ob es um ein Ding oder um mehrere geht.", `„${gegeben}“ steht in der Mehrzahl.`, "Welcher unbestimmte Artikel steht in der Mehrzahl, wo man auf Deutsch gar keinen Artikel sagt?")
        : drei("Überlege, ob das Nomen männlich oder weiblich ist.", def === "l’" ? `Bei „${gegeben}“ verrät der Artikel das Geschlecht nicht. Du musst „${x.de}“ auf Französisch mit „ein“ kennen.` : `Der Artikel in „${gegeben}“ verrät dir das Geschlecht.`, `„${x.fr}“ ist ${genusWort(x.g)}. Welcher unbestimmte Artikel gehört dazu?`),
      erklaerung: mehrzahl
        ? "Die Mehrzahl von un und une ist des. Auf Deutsch steht dort oft gar kein Artikel."
        : `„${x.fr}“ ist ${genusWort(x.g)}, deshalb heißt es ${unbest} ${x.fr}.`,
    });
    return wort(k, "fr", [loesung], {
      reiz: { art: "text", sprache: "fr", text: `${gegeben} → ___ ${form}` },
      falsch: fehleingaben([loesung], mehrzahl ? [
        ["un", "mehrzahl-uebersehen", "Hier sind mehrere gemeint. Gesucht ist der Artikel für die Mehrzahl."],
        ["une", "mehrzahl-uebersehen", "Hier sind mehrere gemeint. Gesucht ist der Artikel für die Mehrzahl."],
        ["les", "bestimmt-statt-unbestimmt", "Das ist der bestimmte Artikel, der schon dasteht. Gesucht ist der unbestimmte."],
        ["de", "form-unvollstaendig", "Fast da, aber dem Artikel fehlt noch ein Buchstabe."],
      ] : [
        [anderes, "genus-verwechselt", genusHinweis],
        ["des", "einzahl-als-mehrzahl", `„${x.fr}“ steht in der Einzahl. Gesucht ist ein Artikel für ein einzelnes Ding.`],
        [def, "bestimmt-statt-unbestimmt", "Das ist der bestimmte Artikel, der schon dasteht. Gesucht ist der unbestimmte."],
      ]),
      hinweis: "Gesucht ist der unbestimmte Artikel. Achte auf Einzahl oder Mehrzahl und auf das Geschlecht.",
    });
  }

  const bestimmt = rng.int(0, 1) === 0;
  const einzahl = bestimmt ? (def === "l’" ? `l’${x.fr}` : `${def} ${x.fr}`) : `${unbest} ${x.fr}`;
  const artikel = bestimmt ? "les" : "des";
  const loesung = `${artikel} ${x.fr}s`;
  const k = kopf("fr6-artikel-unbestimmt", ORT, "Den unbestimmten Artikel schreiben", seed, {
    auftrag: "Setze in die Mehrzahl. Schreibe Artikel und Nomen.",
    tipps: drei("In der Mehrzahl ändern sich zwei Wörter.", `Ist der Artikel in „${einzahl}“ bestimmt oder unbestimmt? Die Art bleibt in der Mehrzahl gleich.`, `Such die Mehrzahl des ${bestimmt ? "bestimmten" : "unbestimmten"} Artikels und häng an „${x.fr}“ das Zeichen der Mehrzahl an.`),
    erklaerung: `Der ${bestimmt ? "bestimmte" : "unbestimmte"} Artikel wird in der Mehrzahl zu ${artikel}, das Nomen bekommt ein s: ${loesung}.`,
  });
  return wort(k, "fr", [loesung], {
    reiz: { art: "text", sprache: "fr", text: `${einzahl} → ___` },
    falsch: fehleingaben([loesung], [
      [`${artikel} ${x.fr}`, "mehrzahl-s-fehlt", "Der Artikel passt. Dem Nomen fehlt noch das Zeichen der Mehrzahl."],
      [`${bestimmt ? "des" : "les"} ${x.fr}s`, "artikelart-gewechselt", "Prüfe, ob der Artikel vorher bestimmt oder unbestimmt war. Daran ändert die Mehrzahl nichts."],
      [`${x.fr}s`, "artikel-fehlt", "Das Nomen allein reicht nicht. Schreibe den Artikel der Mehrzahl davor."],
      [`${bestimmt ? (def === "l’" ? "le" : def) : unbest} ${x.fr}s`, "artikel-nicht-angepasst", "Das Nomen steht schon in der Mehrzahl. Der Artikel muss es auch."],
      [artikel, "nomen-fehlt", "Der Artikel allein reicht nicht. Schreibe auch das Nomen dazu."],
    ]),
    hinweis: "Schreibe zwei Wörter: den Artikel der Mehrzahl und das Nomen in der Mehrzahl.",
  });
}

export const EINTRAEGE_1: readonly Katalogeintrag[] = [
  eintrag({ id: "fr6-artikel-waehlen", format: "S", ort: ORT, titel: "Den bestimmten Artikel wählen", beschreibung: "Du wählst le, la, l’ oder les.",
    stufen: { 1: "le, la oder l’", 2: "auch Mehrzahl mit les", 3: "mit einem Wort vor dem Nomen" } }, artikelWaehlen),
  eintrag({ id: "fr6-artikel-sortieren", format: "Z", ort: ORT, titel: "Nomen nach Artikeln sortieren", beschreibung: "Du sortierst Nomen nach Geschlecht oder Artikel.",
    stufen: { 1: "männlich oder weiblich", 2: "le, la oder l’", 3: "Geschlecht hinter dem Apostroph" } }, artikelSortieren),
  eintrag({ id: "fr6-artikel-unbestimmt", format: "W", ort: ORT, titel: "Den unbestimmten Artikel schreiben", beschreibung: "Du schreibst un, une oder des und bildest die Mehrzahl.",
    stufen: { 1: "un oder une", 2: "aus dem bestimmten Artikel, auch des", 3: "Mehrzahl mit Artikel und Nomen" } }, artikelSchreiben),
];
