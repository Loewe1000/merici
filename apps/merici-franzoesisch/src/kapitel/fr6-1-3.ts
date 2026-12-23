// Unterkapitel fr6-1-3: Verben auf -er, j’ vor Vokal, einfache Verneinung mit ne … pas.
import type { AufgabeC } from "@app/src/content/sprache/aufgaben";
import { auswahl, drei, reihe, wort, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall, type Zufall } from "@app/src/content/sprache/zufall";
import { alsSchritt, beginntMitVokal, eintrag, fehleingaben, kopf } from "./hilfen";
import { PERSONEN, subjekte, type Person, type Subjekt } from "./subjekte";

const ORT = "fr6-1-3";

const ENDUNG: Readonly<Record<Person, string>> = { je: "e", tu: "es", il: "e", nous: "ons", vous: "ez", ils: "ent" };

/** Verben ohne Sonderschreibung. `e`: Ergänzungen, die zu jeder Person passen */
interface Verb { inf: string; de: string; e: readonly string[] }
const v = (inf: string, de: string, ...e: string[]): Verb => ({ inf, de, e });
const VERBEN: readonly Verb[] = [
  v("parler", "sprechen", "français", "anglais", "allemand"),
  v("regarder", "ansehen", "la télé", "un film", "le match", "les photos"),
  v("aimer", "mögen", "le sport", "la musique", "les pommes", "le chocolat"),
  v("habiter", "wohnen", "à Paris", "à Lyon", "ici", "en France"),
  v("chercher", "suchen", "le chat", "la gomme", "un stylo", "les clés"),
  v("jouer", "spielen", "au foot", "au tennis", "aux cartes", "dans le jardin"),
  v("écouter", "hören", "la radio", "la musique", "les oiseaux", "une histoire"),
  v("chanter", "singen", "une chanson", "bien", "sous la douche"),
  v("danser", "tanzen", "bien", "dans le salon", "à la fête"),
  v("dessiner", "zeichnen", "un chien", "une maison", "dans le salon"),
  v("travailler", "arbeiten", "à la maison", "dans le jardin", "beaucoup"),
  v("porter", "tragen", "un pull", "le sac", "des lunettes"),
  v("trouver", "finden", "le stylo", "la salle", "les clés"),
  v("détester", "nicht leiden können", "les épinards", "la pluie", "le bruit"),
  v("adorer", "sehr mögen", "les animaux", "le cinéma", "la glace"),
  v("préparer", "vorbereiten", "un gâteau", "le repas", "la fête"),
  v("aider", "helfen", "mamie", "papi", "à la cuisine"),
  v("raconter", "erzählen", "une histoire", "une blague", "le film"),
  v("inviter", "einladen", "des amis", "mamie", "les cousins"),
  v("arriver", "ankommen", "à l’école", "à la gare", "en bus"),
  v("rentrer", "zurückkommen", "à la maison", "à midi", "en bus"),
  v("marcher", "gehen, laufen", "dans la rue", "dans le parc", "vite"),
];
const VERBEN_VOKAL = VERBEN.filter((x) => beginntMitVokal(x.inf));
const VERBEN_KONS = VERBEN.filter((x) => !beginntMitVokal(x.inf));

export const stamm = (inf: string) => inf.slice(0, -2);
export const form = (inf: string, p: Person) => `${stamm(inf)}${ENDUNG[p]}`;
/** Pronomen und Form, bei je vor Vokal und stummem h mit Apostroph */
const mitPronomen = (pron: string, f: string) => (pron === "je" && beginntMitVokal(f) ? `j’${f}` : `${pron} ${f}`);
const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const PRONOMEN: Readonly<Record<Person, readonly string[]>> = { je: ["je"], tu: ["tu"], il: ["il", "elle", "on"], nous: ["nous"], vous: ["vous"], ils: ["ils", "elles"] };
const ANDERE_PERSONEN = (p: Person) => PERSONEN.filter((x) => x !== p);

const formHinweis = (s: Subjekt, inf: string, p: Person): OptionEntwurf => ({
  text: form(inf, p),
  fehlercode: "er-endung",
  hinweis: s.pronomenSelbst
    ? `Diese Endung gehört nicht zu „${s.text}“. Überlege, welche Endung das Verb bei dieser Person bekommt.`
    : `Diese Endung passt nicht zu „${s.text}“. Ersetze das Subjekt zuerst durch ein Pronomen.`,
});

// ---------------------------------------------------------------- S: Endung wählen

function erWaehlen(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const person = rng.pick(stufe === 2 ? (["il", "nous", "ils"] as const) : stufe === 3 ? (["il", "nous", "vous", "ils"] as const) : PERSONEN);
  const liste = stufe === 2
    ? person === "nous" ? subjekte(3, "nous") : subjekte(2, person)
    : subjekte(stufe, person);
  const s = rng.pick(liste);
  const verb = rng.pick(person === "je" ? VERBEN_KONS : VERBEN);
  const rest = rng.pick(verb.e);
  const richtig = form(verb.inf, person);
  // Formen, die wie die richtige aussehen (je und il), nicht doppelt
  const andere = [...new Set(ANDERE_PERSONEN(person).map((p) => ENDUNG[p]))].filter((e) => e !== ENDUNG[person]);
  const ablenker = rng.auswahl(andere, 3).map((e) => formHinweis(s, verb.inf, ANDERE_PERSONEN(person).find((p) => ENDUNG[p] === e)!));
  const tipps = s.pronomenSelbst
    ? drei("Die Endung richtet sich nach dem Subjekt.", `Das Subjekt ist „${s.text}“. Welche Person ist das?`, `Nimm den Stamm „${stamm(verb.inf)}“ und überlege, welche Endung zu „${s.text}“ gehört.`)
    : drei("Such zuerst das Subjekt und zähle, wie viele gemeint sind.", `Welches Pronomen kann „${s.text}“ ersetzen?`, `„${s.text}“ entspricht ${s.deutsch}. Welche Endung hängt man bei dieser Person an „${stamm(verb.inf)}“?`);
  const k = kopf("fr6-er-waehlen", ORT, "Die richtige Endung wählen", seed, {
    auftrag: `Welche Form von ${verb.inf} (${verb.de}) passt?`,
    tipps,
    erklaerung: `${s.pronomenSelbst ? `Bei „${s.text}“` : `„${s.text}“ entspricht ${s.deutsch}, deshalb`} steht die Endung -${ENDUNG[person]}: ${stamm(verb.inf)} + ${ENDUNG[person]} = ${richtig}.`,
  });
  return auswahl(rng, k, richtig, ablenker, { reiz: { art: "text", sprache: "fr", text: `${s.anrede}${s.text} ___ ${rest}.` } });
}

// ---------------------------------------------------------------- C: Pronomen, dann Form

const PRONOMEN_HINWEIS: Readonly<Record<string, string>> = {
  il: "Dieses Pronomen steht für genau eine männliche Person oder Sache. Passt das zum Subjekt?",
  elle: "Dieses Pronomen steht für genau eine weibliche Person oder Sache. Passt das zum Subjekt?",
  ils: "Dieses Pronomen steht für mehrere, darunter mindestens ein Mann oder Junge. Passt das zum Subjekt?",
  elles: "Dieses Pronomen steht nur für mehrere Frauen oder Mädchen. Passt das zum Subjekt?",
  nous: "Dieses Pronomen heißt „wir“. Bist du selbst bei diesem Subjekt dabei?",
  vous: "Dieses Pronomen heißt „ihr“. Wird hier jemand direkt angesprochen?",
};

const KETTE_SUBJEKTE: Readonly<Record<1 | 2 | 3, readonly Subjekt[]>> = {
  1: [...subjekte(2, "il"), ...subjekte(2, "ils")],
  2: [...subjekte(3, "nous"), ...subjekte(3, "vous").filter((x) => !x.pronomenSelbst)],
  3: [...subjekte(3, "nous"), ...subjekte(3, "vous").filter((x) => !x.pronomenSelbst), ...subjekte(3, "il"), ...subjekte(3, "ils")],
};

/** Ergänzungen, die man verneinen kann, ohne den Artikel zu ändern (kein un, une, des) */
const verneinbar = (e: string) => !/^(un|une|des) /.test(e);

function erKette(seed: number, stufe: 1 | 2 | 3): AufgabeC {
  const rng = zufall(seed);
  const s = rng.pick(KETTE_SUBJEKTE[stufe]);
  const verb = rng.pick(stufe === 3 ? VERBEN.filter((x) => x.e.some(verneinbar)) : VERBEN);
  const rest = rng.pick(stufe === 3 ? verb.e.filter(verneinbar) : verb.e);
  const pron = s.ersatz;
  const richtigeForm = form(verb.inf, s.person);
  const pool = ["il", "elle", "ils", "elles", "nous", "vous"].filter((p) => p !== pron);
  const s1 = auswahl(rng,
    kopf("fr6-er-kette", ORT, "Subjekt ersetzen", seed, {
      auftrag: "Welches Pronomen kann das fette Subjekt ersetzen?",
      tipps: drei("Zähle: Ist es eine Person oder sind es mehrere?", `Prüfe bei „${s.text}“, ob du selbst oder dein Gegenüber dazugehört.`, `„${s.text}“ entspricht ${s.deutsch}. Welches französische Wort ist das?`),
      erklaerung: `„${s.text}“ wird zu ${pron}.`,
    }),
    pron,
    rng.auswahl(pool, 3).map((p) => ({ text: p, fehlercode: "pronomen-falsch", hinweis: PRONOMEN_HINWEIS[p] })),
  );
  const neg = stufe === 3;
  const vokal = beginntMitVokal(richtigeForm);
  const loesung = neg ? `${vokal ? "n’" : "ne "}${richtigeForm} pas` : richtigeForm;
  const andere = ANDERE_PERSONEN(s.person).filter((p) => ENDUNG[p] !== ENDUNG[s.person]);
  const fehler: (readonly [string, string, string])[] = neg
    ? [
        [richtigeForm, "verneinung-fehlt", "Der Satz soll verneint sein. Zwei kleine Wörter gehören um das Verb herum."],
        [`${richtigeForm} pas`, "ne-fehlt", "Ein Teil der Verneinung fehlt noch. Er steht vor dem Verb."],
        [`${pron} ${loesung}`, "subjekt-doppelt", "Das Pronomen steht schon da. Schreibe nur das verneinte Verb."],
        [vokal ? `ne ${richtigeForm} pas` : `n’${richtigeForm} pas`, "ne-apostroph", "Schau auf den ersten Buchstaben des Verbs. Er entscheidet, ob vor ihm ein Apostroph steht."],
        [`${vokal ? "n’" : "ne "}${richtigeForm}`, "pas-fehlt", "Ein Teil der Verneinung fehlt noch. Er steht hinter dem Verb."],
        ...andere.map((p) => [`${beginntMitVokal(verb.inf) ? "n’" : "ne "}${form(verb.inf, p)} pas`, "er-endung", "Die Verneinung passt, aber die Endung nicht zum Pronomen."] as const),
      ]
    : [
        [verb.inf, "grundform-statt-form", "Das ist die Grundform. Häng an den Stamm die Endung, die zum Pronomen passt."],
        ...andere.map((p) => [form(verb.inf, p), "er-endung", `Diese Endung passt nicht zu „${pron}“. Überlege, welche Person das ist.`] as const),
        [stamm(verb.inf), "endung-fehlt", "Dem Stamm fehlt noch die Endung."],
        [`${pron} ${richtigeForm}`, "subjekt-doppelt", "Das Pronomen steht schon da. Schreibe nur das Verb."],
      ];
  const s2 = wort(
    kopf("fr6-er-kette", ORT, "Verb einsetzen", seed, {
      auftrag: neg ? `Verneine mit ne … pas: Setze ${verb.inf} ein.` : `Setze ${verb.inf} in der passenden Form ein.`,
      tipps: neg
        ? drei("Die Verneinung besteht aus zwei Teilen, die das Verb einrahmen.", `Bilde zuerst die Form von ${verb.inf} für „${pron}“.`, `Setze den ersten Teil der Verneinung vor die Form und den zweiten dahinter. Beginnt die Form von ${verb.inf} mit einem Selbstlaut oder einem stummen h?`)
        : drei("Trenne zuerst den Stamm von der Grundform ab.", `Der Stamm ist „${stamm(verb.inf)}“.`, `Welche Endung gehört bei ${verb.inf} zu „${pron}“?`),
      erklaerung: neg
        ? `Zu „${pron}“ heißt die Form ${richtigeForm}. ne … pas rahmt das Verb ein${vokal ? ", vor Selbstlaut oder stummem h wird ne zu n’" : ""}: ${pron} ${loesung}.`
        : `Zu „${pron}“ gehört die Endung -${ENDUNG[s.person]}: ${pron} ${richtigeForm}.`,
    }),
    "fr", [loesung],
    { vor: pron, nach: `${rest}.`, falsch: fehleingaben([loesung], fehler), hinweis: "Prüfe, ob die Endung zum Pronomen passt und ob alles Nötige dasteht." },
  );
  return {
    ...kopf("fr6-er-kette", ORT, "Subjekt ersetzen, Verb bilden", seed, {
      auftrag: neg ? "Erst das Pronomen, dann das verneinte Verb." : "Erst das Pronomen, dann die Verbform.",
      tipps: drei("Geh in zwei Schritten vor: erst das Subjekt, dann das Verb.", `Überlege, wen „${s.text}“ meint.`, `Aus der Person von „${s.text}“ folgt die Endung von ${verb.inf}.`),
      erklaerung: `${gross(pron)} ${loesung} ${rest}.`,
    }),
    format: "C",
    reiz: { art: "text", sprache: "fr", text: `**${s.text}** ___ ${rest}. (${verb.inf}${neg ? ", verneint" : ""})` },
    schritte: [alsSchritt(s1), alsSchritt(s2)],
    inhalt: `${s.text}|${verb.inf}|${rest}`,
  };
}

// ---------------------------------------------------------------- W: Verbform schreiben

function erSchreiben(seed: number, stufe: 1 | 2 | 3) {
  const rng: Zufall = zufall(seed);
  const person = rng.pick(stufe === 1 ? PERSONEN : stufe === 2 ? (["je", "je", "tu", "il", "nous"] as const) : (["il", "nous", "vous", "ils"] as const));
  // Stufe 1 ohne je (j’ kommt in Stufe 2), Stufe 2 oft mit je und Vokal
  const p = stufe === 1 && person === "je" ? rng.pick(["tu", "il", "nous", "vous", "ils"] as const) : person;
  const verb = rng.pick(stufe === 2 && p === "je" && rng.int(0, 1) === 0 ? VERBEN_VOKAL : VERBEN);
  const rest = rng.pick(verb.e);
  const f = form(verb.inf, p);
  const andere = ANDERE_PERSONEN(p).filter((x) => ENDUNG[x] !== ENDUNG[p]);

  if (stufe === 2) {
    const pron = rng.pick(PRONOMEN[p]);
    const loesung = mitPronomen(pron, f);
    const k = kopf("fr6-er-schreiben", ORT, "Verbform schreiben", seed, {
      auftrag: `Schreibe Pronomen und Verb zusammen. Es geht um ${verb.inf} (${verb.de}).`,
      tipps: drei("Bilde zuerst die Verbform, dann setze das Pronomen davor.", `Der Stamm von ${verb.inf} ist „${stamm(verb.inf)}“.`, `Das Pronomen ist „${pron}“. Achte darauf, womit die Verbform beginnt.`),
      erklaerung: pron === "je" && beginntMitVokal(f) ? `Vor Selbstlaut oder stummem h wird aus je ein j’: ${loesung}.` : `Zu „${pron}“ gehört die Endung -${ENDUNG[p]}: ${loesung}.`,
    });
    const falsch: (readonly [string, string, string])[] = [
      ...(pron === "je" && beginntMitVokal(f) ? [[`je ${f}`, "elision-fehlt", "Vor Selbstlaut oder stummem h wird das Pronomen mit Apostroph verkürzt."] as const, [`j’ ${f}s`, "er-endung", "Prüfe die Endung des Verbs."] as const] : []),
      ...(pron === "je" && !beginntMitVokal(f) ? [[`j’${f}`, "elision-zu-viel", "Die Verbform beginnt mit einem Mitlaut. Dann bleibt das Pronomen ganz."] as const] : []),
      [f, "pronomen-fehlt", "Das Verb allein reicht nicht. Schreibe das Pronomen davor."],
      [`${pron} ${verb.inf}`, "grundform-statt-form", "Die Grundform muss noch zur Person passen."],
      ...andere.map((x) => [mitPronomen(pron, form(verb.inf, x)), "er-endung", `Diese Endung gehört zu einer anderen Person als „${pron}“.`] as const),
    ];
    return wort(k, "fr", [loesung], {
      reiz: { art: "text", sprache: "fr", text: `___ ${rest}. (${pron}, ${verb.inf})` },
      falsch: fehleingaben([loesung], falsch),
      hinweis: "Schreibe erst das Pronomen und dann die Verbform mit passender Endung.",
    });
  }

  if (stufe === 3) {
    const s = rng.pick(subjekte(3, p).filter((x) => !x.pronomenSelbst));
    const k = kopf("fr6-er-schreiben", ORT, "Verbform schreiben", seed, {
      auftrag: `Schreibe die Form von ${verb.inf} (${verb.de}).`,
      tipps: drei("Finde zuerst heraus, wer im Satz etwas tut.", `Welches Pronomen steht für „${s.text}“?`, `„${s.text}“ entspricht ${s.deutsch}. Welche Endung bekommt „${stamm(verb.inf)}“ dann?`),
      erklaerung: `„${s.text}“ wird zu ${s.ersatz}, deshalb heißt es ${f}.`,
    });
    return wort(k, "fr", [f], {
      reiz: { art: "text", sprache: "fr", text: `${s.text} ___ ${rest}.` },
      falsch: fehleingaben([f], [
        [verb.inf, "grundform-statt-form", "Das ist die Grundform. Sie muss noch zum Subjekt passen."],
        [stamm(verb.inf), "endung-fehlt", "Dem Stamm fehlt noch die Endung."],
        ...andere.map((x) => [form(verb.inf, x), "er-endung", "Diese Endung passt nicht zum Subjekt. Ersetze es zuerst durch ein Pronomen."] as const),
        [`${s.ersatz} ${f}`, "subjekt-doppelt", "Das Subjekt steht schon im Satz. Schreibe nur das Verb."],
      ]),
      hinweis: "Ersetze das Subjekt durch ein Pronomen und bilde dann die Form.",
    });
  }

  const pron = rng.pick(PRONOMEN[p]);
  const k = kopf("fr6-er-schreiben", ORT, "Verbform schreiben", seed, {
    auftrag: `Schreibe die Form von ${verb.inf} (${verb.de}).`,
    tipps: drei("Zerlege das Verb in Stamm und Endung.", `Der Stamm von ${verb.inf} ist „${stamm(verb.inf)}“.`, `Welche Endung gehört bei Verben auf -er zu „${pron}“?`),
    erklaerung: `Zu „${pron}“ gehört die Endung -${ENDUNG[p]}: ${pron} ${f}.`,
  });
  return wort(k, "fr", [f], {
    reiz: { art: "text", sprache: "fr", text: `${gross(pron)} ___ ${rest}.` },
    falsch: fehleingaben([f], [
      [verb.inf, "grundform-statt-form", "Das ist die Grundform. Sie muss noch zum Pronomen passen."],
      [stamm(verb.inf), "endung-fehlt", "Dem Stamm fehlt noch die Endung."],
      ...andere.map((x) => [form(verb.inf, x), "er-endung", `Diese Endung gehört nicht zu „${pron}“.`] as const),
      [`${pron} ${f}`, "subjekt-doppelt", "Das Pronomen steht schon im Satz. Schreibe nur das Verb."],
    ]),
    hinweis: "Prüfe die Endung. Sie richtet sich nach dem Pronomen.",
  });
}

// ---------------------------------------------------------------- R: Verneinung

interface Satz { subj: string; person: Person; verb: string; rest: string }
const z = (subj: string, person: Person, verb: string, rest = ""): Satz => ({ subj, person, verb, rest });

const NEG1: readonly Satz[] = [
  z("Je", "je", "parler", "anglais"), z("Tu", "tu", "parler", "allemand"), z("Il", "il", "regarder", "la télé"), z("Elle", "il", "regarder", "le match"),
  z("Nous", "nous", "chanter", "sous la douche"), z("Vous", "vous", "danser", "bien"), z("Ils", "ils", "jouer", "au foot"), z("Elles", "ils", "jouer", "au tennis"),
  z("Je", "je", "chercher", "le chat"), z("Tu", "tu", "chercher", "la gomme"), z("Il", "il", "travailler", "à la maison"), z("Elle", "il", "porter", "le sac"),
  z("Nous", "nous", "jouer", "aux cartes"), z("Vous", "vous", "trouver", "les clés"), z("Ils", "ils", "préparer", "le repas"), z("Elles", "ils", "rentrer", "à midi"),
  z("Je", "je", "détester", "la pluie"), z("Tu", "tu", "raconter", "le film"), z("Il", "il", "marcher", "vite"), z("Nous", "nous", "regarder", "les photos"),
  z("Vous", "vous", "parler", "français"), z("Ils", "ils", "danser", "dans le salon"), z("Je", "je", "travailler", "beaucoup"), z("Elle", "il", "chanter", "bien"),
  z("Tu", "tu", "jouer", "dans le jardin"), z("Nous", "nous", "chercher", "la salle"), z("Vous", "vous", "préparer", "la fête"), z("Il", "il", "porter", "le pull"),
];
const NEG2: readonly Satz[] = [
  z("Léa", "il", "regarder", "la télé"), z("Tom", "il", "jouer", "au foot"), z("Amina", "il", "chanter", "bien"), z("Noah", "il", "parler", "allemand"),
  z("Mes parents", "ils", "regarder", "le match"), z("Les filles", "ils", "jouer", "au tennis"), z("Paul et moi", "nous", "travailler", "beaucoup"), z("Toi et Nina", "vous", "danser", "bien"),
  z("Mon frère", "il", "chercher", "le stylo"), z("Ma sœur", "il", "porter", "le sac"), z("Les garçons", "ils", "préparer", "le repas"), z("La voisine", "il", "trouver", "les clés"),
  z("Hugo", "il", "détester", "la pluie"), z("Chloé", "il", "raconter", "le film"), z("Mes copains", "ils", "rentrer", "à midi"), z("Les enfants", "ils", "marcher", "vite"),
  z("Mon père", "il", "danser", "dans le salon"), z("Ma mère", "il", "parler", "anglais"), z("Yanis", "il", "jouer", "aux cartes"), z("Inès", "il", "chercher", "la gomme"),
  z("Malik", "il", "travailler", "dans le jardin"), z("Les voisines", "ils", "chanter", "sous la douche"), z("Toi et ton frère", "vous", "regarder", "les photos"), z("Léa et moi", "nous", "préparer", "la fête"),
  z("Le prof de sport", "il", "porter", "le pull"), z("Sofia", "il", "jouer", "dans le jardin"),
];
const NEG3: readonly Satz[] = [
  z("Je", "je", "aimer", "le sport"), z("Tu", "tu", "aimer", "la musique"), z("Il", "il", "aimer", "les pommes"), z("Nous", "nous", "aimer", "le chocolat"),
  z("Vous", "vous", "écouter", "la radio"), z("Ils", "ils", "écouter", "le prof"), z("Elles", "ils", "habiter", "à Paris"), z("Je", "je", "habiter", "ici"),
  z("Tu", "tu", "habiter", "à Lyon"), z("Nous", "nous", "écouter", "la musique"), z("Léa", "il", "adorer", "le cinéma"), z("Tom", "il", "aider", "le prof"),
  z("Mes parents", "ils", "habiter", "en France"), z("Amina", "il", "aider", "maman"), z("Les garçons", "ils", "arriver", "à la gare"), z("Hugo", "il", "arriver", "en bus"),
  z("Je", "je", "adorer", "les animaux"), z("Vous", "vous", "arriver", "à l’école"), z("Noah et moi", "nous", "adorer", "la glace"), z("Toi et Nina", "vous", "aimer", "le bruit"),
  z("Ma sœur", "il", "écouter", "la musique"), z("Les filles", "ils", "aimer", "la pluie"), z("Elle", "il", "habiter", "à Paris"), z("Il", "il", "écouter", "la radio"),
  z("Ils", "ils", "aimer", "les épinards"), z("Tu", "tu", "aider", "la voisine"),
];

function erVerneinen(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const x = rng.pick(stufe === 1 ? NEG1 : stufe === 2 ? NEG2 : NEG3);
  const f = form(x.verb, x.person);
  const vokal = beginntMitVokal(f);
  const ne = vokal ? "n’" : "ne";
  const subj = x.subj;
  const obj = `${x.rest}.`;
  const satz = [subj, ne, f, "pas", obj];
  const verbindung = vokal ? `n’${f}` : `ne ${f}`;
  const ganz = `${subj} ${verbindung} pas ${obj}`;
  const k = kopf("fr6-er-verneinen", ORT, "Sätze verneinen", seed, {
    auftrag: "Lege die Kärtchen zu einem verneinten Satz.",
    tipps: drei(
      "Ein französischer Satz beginnt wie ein deutscher mit dem Subjekt. Danach kommt die Verneinung nicht in einem Stück.",
      `Such das Verb „${f}“. Die Verneinung besteht aus zwei Teilen, die es einrahmen.`,
      `Sprich den Satz zuerst ohne Verneinung. Welches kurze Wort gehört dann direkt vor „${f}“ und welches direkt dahinter?`,
    ),
    erklaerung: `Bei ne … pas steht ne vor dem Verb und pas direkt dahinter${vokal ? "; vor Selbstlaut oder stummem h wird ne zu n’" : ""}: ${ganz}`,
  });
  return reihe(rng, k, satz, {
    sprache: "fr",
    falsch: [
      { reihe: [subj, f, ne, "pas", obj], fehlercode: "ne-hinter-verb", hinweis: "Ein Teil der Verneinung gehört vor das Verb." },
      { reihe: [subj, ne, "pas", f, obj], fehlercode: "pas-vor-verb", hinweis: "Die beiden Teile der Verneinung stehen nicht nebeneinander. Das Verb gehört dazwischen." },
      { reihe: [subj, f, obj, ne, "pas"], fehlercode: "verneinung-am-ende", hinweis: "Im Französischen steht die Verneinung nicht am Satzende, sondern um das Verb herum." },
      { reihe: [subj, "pas", f, ne, obj], fehlercode: "teile-vertauscht", hinweis: "Die beiden Teile der Verneinung sind vertauscht." },
    ],
  });
}

export const EINTRAEGE_3: readonly Katalogeintrag[] = [
  eintrag({ id: "fr6-er-waehlen", format: "S", ort: ORT, titel: "Die richtige Endung wählen", beschreibung: "Du wählst die passende Form des Verbs.",
    stufen: { 1: "mit Pronomen", 2: "mit Namen und Gruppen", 3: "zusammengesetzte Subjekte und Anrede" } }, erWaehlen),
  eintrag({ id: "fr6-er-kette", format: "C", ort: ORT, titel: "Subjekt ersetzen, Verb bilden", beschreibung: "Du bestimmst das Pronomen und setzt das Verb ein.",
    stufen: { 1: "er, sie und Mehrzahl", 2: "mit „moi“ und „toi“", 3: "mit Verneinung" } }, erKette),
  eintrag({ id: "fr6-er-schreiben", format: "W", ort: ORT, titel: "Verbform schreiben", beschreibung: "Du schreibst die Verbform selbst.",
    stufen: { 1: "Endung zum Pronomen", 2: "mit Pronomen, auch j’", 3: "Subjekt aus Namen und Gruppen" } }, erSchreiben),
  eintrag({ id: "fr6-er-verneinen", format: "R", ort: ORT, titel: "Sätze verneinen", beschreibung: "Du baust Sätze mit ne … pas.",
    stufen: { 1: "mit Pronomen", 2: "mit Namen und Gruppen", 3: "n’ vor Selbstlaut und stummem h" } }, erVerneinen),
];
