// Unterkapitel fr6-1-2: Das Verb être, Personalpronomen (mit on und höflichem vous), C’est und Ce sont.
import type { AufgabeZ } from "@app/src/content/sprache/aufgaben";
import { auswahl, drei, wort, zuordnen, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";
import { eintrag, fehleingaben, kopf } from "./hilfen";
import { PERSONEN, subjekte, type Person, type Subjekt } from "./subjekte";

const ORT = "fr6-1-2";

export const ETRE: Readonly<Record<Person, string>> = { je: "suis", tu: "es", il: "est", nous: "sommes", vous: "êtes", ils: "sont" };

/** Ortsangaben ohne Angleichung, zu jedem Subjekt sinnvoll */
const ORTE: readonly string[] = [
  "à la gare", "à la maison", "au parc", "dans le jardin", "au restaurant", "à Paris", "à Lyon", "chez mamie", "en vacances", "à la piscine",
  "dans la cuisine", "au cinéma", "à la bibliothèque", "devant l’école", "dans le bus", "au musée", "à la plage", "en ville",
];

const formHinweis = (s: Subjekt, falsch: Person): OptionEntwurf => ({
  text: ETRE[falsch],
  fehlercode: "etre-person",
  hinweis: s.pronomenSelbst
    ? `Diese Form gehört zu einer anderen Person als „${s.text}“. Geh die Reihe von être der Reihe nach durch.`
    : `Diese Form passt nicht zu „${s.text}“. Überlege zuerst, welches Pronomen dafür stehen kann.`,
});

const formTipps = (s: Subjekt) => s.pronomenSelbst
  ? drei("Schau, wer im Satz gemeint ist. Danach richtet sich das Verb.", `Das Pronomen ist „${s.text}“. Welche Person ist das?`, `Sage die Formen von être ab der ersten Person auf und halte bei „${s.text}“ an.`)
  : drei("Such zuerst das Subjekt: Wer ist dort?", `Welches Pronomen kann „${s.text}“ ersetzen?`, `„${s.text}“ entspricht ${s.deutsch}. Welche Form von être gehört zu dieser Person?`);

const formErklaerung = (s: Subjekt, rest: string) => s.pronomenSelbst
  ? `Zu „${s.text}“ gehört die Form ${ETRE[s.person]}: ${s.text} ${ETRE[s.person]} ${rest}.`
  : `„${s.text}“ kannst du durch ${s.ersatz} ersetzen. Deshalb heißt es ${ETRE[s.person]}.`;

/** vier Formen: die richtige und drei andere */
function formAblenker(rng: Zufall, s: Subjekt): OptionEntwurf[] {
  return rng.auswahl(PERSONEN.filter((p) => p !== s.person), 3).map((p) => formHinweis(s, p));
}

/** Stufe 2: Namen und Nomen, dazu „… et moi“ und „Toi et …“ für nous und vous */
const namenSubjekte = (p: Person): readonly Subjekt[] =>
  p === "nous" || p === "vous" ? subjekte(3, p).filter((x) => !x.pronomenSelbst) : subjekte(2, p);
const personenWahl = (rng: Zufall, stufe: 1 | 2 | 3): Person => rng.pick(stufe === 1 ? PERSONEN : (["il", "nous", "vous", "ils"] as const));

function etreWaehlen(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const person = personenWahl(rng, stufe);
  const s = rng.pick(stufe === 2 ? namenSubjekte(person) : subjekte(stufe, person));
  const rest = rng.pick(ORTE);
  const k = kopf("fr6-etre-waehlen", ORT, "Die Form von être wählen", seed, {
    auftrag: "Welche Form von être passt in die Lücke?",
    tipps: formTipps(s),
    erklaerung: formErklaerung(s, rest),
  });
  return auswahl(rng, k, ETRE[s.person], formAblenker(rng, s), { reiz: { art: "text", sprache: "fr", text: `${s.anrede}${s.text} ___ ${rest}.` } });
}

// ---------------------------------------------------------------- Z: Pronomen und Formen

function etreZuordnen(seed: number, stufe: 1 | 2 | 3): AufgabeZ {
  const rng = zufall(seed);
  // Stufe 3 ohne je und tu: dort stehen Namen und Gruppen, die man erst durch ein Pronomen ersetzt
  const personen = rng.auswahl(stufe === 3 ? (["il", "nous", "vous", "ils"] as const) : PERSONEN, 4);
  const subs = personen.map((p) => rng.pick(subjekte(stufe === 3 ? 3 : 1, p).filter((x) => !x.anrede)));
  const orte = rng.auswahl(ORTE, 4);
  const rechts = personen.map((p, i) => (stufe === 1 ? ETRE[p] : `${ETRE[p]} ${orte[i]}.`));
  const paare = subs.map((s, i) => ({ links: s.text, rechts: rechts[i] }));
  const falsch = subs.flatMap((s, i) => rechts.flatMap((r, j) => (i === j ? [] : [{
    links: s.text, rechts: r, fehlercode: "etre-person",
    hinweis: stufe === 3
      ? `Welches Pronomen kann „${s.text}“ ersetzen? Danach richtet sich die Form.`
      : `Wer ist mit „${s.text}“ gemeint? Geh die Formen von être der Reihe nach durch.`,
  }])));
  const erster = rng.pick(subs);
  const texte = {
    auftrag: stufe === 1 ? "Welche Form von être gehört zu welchem Pronomen?" : "Was passt zusammen? Verbinde zu Sätzen.",
    tipps: drei(
      "Jedes Subjekt braucht seine eigene Form. Beginne mit dem, bei dem du sicher bist.",
      stufe === 3 ? "Ersetze jedes Subjekt in Gedanken durch ein Pronomen." : "Sage die Formen von être in der festen Reihenfolge der Personen auf.",
      `Nimm dir „${erster.text}“ vor. Ist das eine Person oder sind es mehrere, und bist du selbst dabei?`,
    ),
    erklaerung: `Richtig ist: ${subs.map((s, i) => `${s.text} ${rechts[i].replace(/\.$/, "")}`).join(", ")}.`,
  };
  return zuordnen(rng, kopf("fr6-etre-zuordnen", ORT, "être und die Pronomen", seed, texte), paare, {
    sprache: "fr", koepfe: stufe === 1 ? ["Pronomen", "Form von être"] : ["Wer?", "Satzende"], falsch,
  });
}

// ---------------------------------------------------------------- S: C’est / Ce sont

const DINGE: readonly (readonly [string, string])[] = [
  ["un chien", "des chiens"], ["une maison", "des maisons"], ["un livre", "des livres"], ["une gomme", "des gommes"], ["un vélo", "des vélos"],
  ["une chaise", "des chaises"], ["un ami", "des amis"], ["une école", "des écoles"], ["un cahier", "des cahiers"], ["une pomme", "des pommes"],
  ["un lapin", "des lapins"], ["une fleur", "des fleurs"], ["un arbre", "des arbres"], ["une orange", "des oranges"], ["un ballon", "des ballons"],
  ["une fille", "des filles"], ["un garçon", "des garçons"], ["une voiture", "des voitures"],
];
/** `anders`: derselbe Begleiter in der anderen Anzahl (für Ablenker), `de`: deutsche Bedeutung */
const l = (fr: string, plural: boolean, anders: string, de: string) => ({ fr, plural, anders, de });
const LEUTE = [
  l("mon frère", false, "mes", "mein Bruder"),
  l("mes parents", true, "mon", "meine Eltern"),
  l("ma sœur", false, "mes", "meine Schwester"),
  l("mes copains", true, "mon", "meine Freunde"),
  l("le père de Yanis", false, "les", "der Vater von Yanis"),
  l("les cousins de Nina", true, "le", "die Cousins von Nina"),
  l("la mère d’Amina", false, "les", "die Mutter von Amina"),
  l("les copines de Léa", true, "la", "die Freundinnen von Léa"),
  l("le chat de Tom", false, "les", "die Katze von Tom"),
  l("les lapins de Sofia", true, "le", "die Kaninchen von Sofia"),
  l("ma tante", false, "mes", "meine Tante"),
  l("mes grands-parents", true, "mon", "meine Großeltern"),
  l("le vélo de Malik", false, "les", "das Fahrrad von Malik"),
  l("les stylos de Chloé", true, "le", "die Kulis von Chloé"),
  l("mon cartable", false, "mes", "mein Schulranzen"),
  l("mes livres", true, "mon", "meine Bücher"),
  l("la maison de Noah", false, "les", "das Haus von Noah"),
  l("les photos d’Hugo", true, "la", "die Fotos von Hugo"),
  l("mon oncle", false, "mes", "mein Onkel"),
  l("mes voisins", true, "mon", "meine Nachbarn"),
  l("la chambre d’Inès", false, "les", "das Zimmer von Inès"),
  l("les crayons de Karim", true, "le", "die Bleistifte von Karim"),
  l("le frère d’Hugo", false, "les", "der Bruder von Hugo"),
  l("les sœurs de Sofia", true, "la", "die Schwestern von Sofia"),
  l("ma cousine", false, "mes", "meine Cousine"),
  l("mes copines", true, "ma", "meine Freundinnen"),
  l("le sac de Léa", false, "les", "die Tasche von Léa"),
  l("les cahiers de Noah", true, "le", "die Hefte von Noah"),
  l("mon école", false, "mes", "meine Schule"),
  l("mes cousins", true, "mon", "meine Cousins"),
];

function cest(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const plural = rng.int(0, 1) === 1;
  if (stufe < 3) {
    const phrase = stufe === 1 ? rng.pick(DINGE)[plural ? 1 : 0] : rng.pick(LEUTE.filter((x) => x.plural === plural)).fr;
    const richtig = plural ? "Ce sont" : "C’est";
    const anderes = plural ? "C’est" : "Ce sont";
    const k = kopf("fr6-etre-cest", ORT, "C’est oder Ce sont?", seed, {
      auftrag: "Was steht am Anfang des Satzes?",
      tipps: drei(
        "Achte darauf, ob hinter der Lücke eines oder mehrere stehen.",
        `Schau dir den Begleiter in „${phrase}“ an: Zeigt er Einzahl oder Mehrzahl?`,
        `„${phrase}“ steht in der ${plural ? "Mehrzahl" : "Einzahl"}. Welche Fügung heißt „${plural ? "das sind" : "das ist"}“?`,
      ),
      erklaerung: plural ? `„${phrase}“ ist Mehrzahl, deshalb steht Ce sont.` : `„${phrase}“ ist Einzahl, deshalb steht C’est.`,
    });
    // dritte Option: gleich klingende Schreibung, passend zur Anzahl
    const klang: OptionEntwurf = plural
      ? { text: "Ces sont", fehlercode: "cest-form", hinweis: "„Ces“ heißt „diese“ und steht vor einem Nomen. Prüfe das erste Wort." }
      : { text: "S’est", fehlercode: "cest-form", hinweis: "Das klingt beim Sprechen ähnlich. Achte auf den ersten Buchstaben." };
    return auswahl(rng, k, richtig, [
      { text: anderes, fehlercode: "cest-zahl", hinweis: `Schau auf „${phrase}“: Ist das eines oder mehrere?` },
      klang,
    ], { reiz: { art: "text", sprache: "fr", text: `___ ${phrase}.` } });
  }
  const x = rng.pick(LEUTE.filter((e) => e.plural === plural));
  const nomen = x.fr.split(" ").slice(1);
  const rest = nomen.join(" ");
  const anfaenge = plural ? ["Ce sont", "C’est"] : ["C’est", "Ce sont"];
  const satz = `${anfaenge[0]} ${x.fr}.`;
  const deutsch = `Das ${plural ? "sind" : "ist"} ${x.de}.`;
  const k = kopf("fr6-etre-cest", ORT, "C’est oder Ce sont?", seed, {
    auftrag: "Du zeigst auf ein Foto. Welcher französische Satz passt zum deutschen?",
    tipps: drei(
      "Vergleiche in jeder Antwort den Anfang und das Wort direkt vor dem Nomen.",
      `Ist in „${deutsch}“ eines gemeint oder mehrere?`,
      "Prüfe: Passen Anfang und Begleiter beide zur gleichen Anzahl?",
    ),
    erklaerung: `Zum Zeigen steht C’est vor der Einzahl und Ce sont vor der Mehrzahl, auch der Begleiter richtet sich danach: ${satz}`,
  });
  const ablenker: OptionEntwurf[] = [
    { text: `${anfaenge[1]} ${x.fr}.`, fehlercode: "cest-zahl", hinweis: "Der Anfang passt nicht zur Anzahl. Ist im deutschen Satz eines oder mehrere gemeint?" },
    { text: `${anfaenge[0]} ${x.anders} ${rest}.`, fehlercode: "cest-begleiter", hinweis: `Der Anfang passt. Schau auf das Wort vor „${rest}“: Passt „${x.anders}“ zur Anzahl?` },
    { text: `${anfaenge[1]} ${x.anders} ${rest}.`, fehlercode: "cest-zahl", hinweis: `Ist im deutschen Satz eines oder mehrere gemeint? Prüfe danach den Anfang und „${x.anders}“.` },
  ];
  return auswahl(rng, k, satz, ablenker, { reiz: { art: "text", sprache: "de", text: deutsch } });
}

// ---------------------------------------------------------------- W

function etreSchreiben(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const person = personenWahl(rng, stufe);
  const s = rng.pick(stufe === 2 ? namenSubjekte(person) : subjekte(stufe, person).filter((x) => stufe < 3 || !x.pronomenSelbst));
  const rest = rng.pick(ORTE);
  const andere = PERSONEN.filter((p) => p !== s.person);
  if (stufe < 3) {
    const loesung = ETRE[s.person];
    const k = kopf("fr6-etre-schreiben", ORT, "être selbst schreiben", seed, {
      auftrag: "Schreibe die passende Form von être.",
      tipps: formTipps(s),
      erklaerung: formErklaerung(s, rest),
    });
    return wort(k, "fr", [loesung], {
      reiz: { art: "text", sprache: "fr", text: `${s.anrede}${s.text} ___ ${rest}.` },
      falsch: fehleingaben([loesung], [
        ["être", "grundform-statt-form", "Das ist die Grundform. Das Verb muss zum Subjekt passen."],
        [`${s.text} ${loesung}`, "subjekt-doppelt", "Das Subjekt steht schon im Satz. Schreibe nur die Form des Verbs."],
        [`${s.ersatz} ${loesung}`, "subjekt-doppelt", "Das Subjekt steht schon im Satz. Schreibe nur die Form des Verbs."],
        ...(loesung === "es" ? [["est", "etre-endung", "Diese Form klingt ähnlich, gehört aber zu er oder sie. Prüfe das Wortende."] as const] : []),
        ...andere.map((p) => [ETRE[p], "etre-person", `Diese Form gehört zu einer anderen Person. Überlege noch einmal, wer mit „${s.text}“ gemeint ist.`] as const),
      ]),
      hinweis: "Gesucht ist eine Form von être. Richte sie nach dem Subjekt.",
    });
  }
  const pron = s.ersatz;
  const form = ETRE[s.person];
  const loesungen = [`${pron} ${form}`, ...(s.person === "nous" ? ["on est"] : [])];
  const k = kopf("fr6-etre-schreiben", ORT, "être selbst schreiben", seed, {
    auftrag: "Ersetze das fette Subjekt durch ein Pronomen und ergänze être.",
    tipps: drei(
      "Überlege zuerst, für wen das fette Wort steht, und wähle dann das Verb dazu.",
      `Wie würdest du „${s.text}“ auf Deutsch kurz nennen: er, sie, wir oder ihr?`,
      `„${s.text}“ entspricht ${s.deutsch}. Such das französische Pronomen dafür und setze die passende Form von être dahinter.`,
    ),
    erklaerung: `„${s.text}“ wird zu ${pron}. Dazu gehört die Form ${form}: ${pron} ${form} ${rest}.`,
  });
  const falschePronomen = ["il", "elle", "nous", "vous", "ils", "elles"].filter((p) => p !== pron && !(s.person === "nous" && p === "on"));
  return wort(k, "fr", loesungen, {
    reiz: { art: "text", sprache: "fr", text: `**${s.text}** → ___ ${rest}.` },
    falsch: fehleingaben(loesungen, [
      [form, "pronomen-fehlt", "Das Verb allein reicht nicht. Schreibe das Pronomen davor."],
      [pron, "verb-fehlt", "Das Pronomen allein reicht nicht. Schreibe auch die Form von être dazu."],
      ...falschePronomen.map((p) => [`${p} ${form}`, "pronomen-falsch", `Dieses Pronomen passt nicht zu „${s.text}“. Achte darauf, wie viele es sind, ob es Frauen oder Männer sind und ob du selbst dabei bist.`] as const),
      ...andere.map((p) => [`${pron} ${ETRE[p]}`, "etre-person", "Pronomen und Verb passen nicht zusammen. Prüfe die Form von être."] as const),
    ]),
    hinweis: "Schreibe zwei Wörter: erst das Pronomen, dann die Form von être.",
  });
}

export const EINTRAEGE_2: readonly Katalogeintrag[] = [
  eintrag({ id: "fr6-etre-zuordnen", format: "Z", ort: ORT, titel: "être und die Pronomen", beschreibung: "Du verbindest Personen mit der passenden Form von être.",
    stufen: { 1: "Pronomen und Form", 2: "Pronomen und Satzende", 3: "Namen und Gruppen statt Pronomen" } }, etreZuordnen),
  eintrag({ id: "fr6-etre-waehlen", format: "S", ort: ORT, titel: "Die Form von être wählen", beschreibung: "Du wählst im Satz die richtige Form.",
    stufen: { 1: "mit Pronomen", 2: "mit Namen und Gruppen", 3: "lange Subjekte und höfliche Anrede" } }, etreWaehlen),
  eintrag({ id: "fr6-etre-cest", format: "S", ort: ORT, titel: "C’est oder Ce sont?", beschreibung: "Du stellst Dinge und Menschen vor.",
    stufen: { 1: "mit un, une und des", 2: "mit mon, ma, mes und Namen", 3: "aus dem Deutschen, mit Begleiter" } }, cest),
  eintrag({ id: "fr6-etre-schreiben", format: "W", ort: ORT, titel: "être selbst schreiben", beschreibung: "Du schreibst die Form von être.",
    stufen: { 1: "mit Pronomen", 2: "mit Namen und Gruppen", 3: "Subjekt durch Pronomen ersetzen" } }, etreSchreiben),
];
