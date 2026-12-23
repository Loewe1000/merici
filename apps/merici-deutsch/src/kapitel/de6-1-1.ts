/**
 * de6-1-1 Wortarten bestimmen. Grundlage ist eine Sammlung eigener Sätze, in denen jedes Wort mit seiner Wortart ausgezeichnet ist.
 */
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Level } from "@app/src/content/types";
import { zufall } from "@app/src/content/sprache/zufall";
import { auswahl, drei, koerbe, wort } from "@app/src/content/sprache/bau";
import { eintrag, kopfVon } from "./de6-gemeinsam";
import { GLEICHE_FORM, SAETZE, WOERTER, type Art, type Token } from "./de6-1-1-daten";

const ORT = "de6-1-1";

const NAME: Readonly<Record<Art, string>> = {
  n: "Nomen", v: "Verb", a: "Adjektiv", ar: "Artikel", pp: "Personalpronomen", po: "Possessivpronomen",
  pr: "Präposition", k: "Konjunktion", av: "Adverb", rel: "Relativpronomen", dem: "Demonstrativpronomen",
};
const SCHLUESSEL: Readonly<Record<Art, string>> = {
  n: "nomen", v: "verb", a: "adjektiv", ar: "artikel", pp: "personalpronomen", po: "possessivpronomen",
  pr: "praeposition", k: "konjunktion", av: "adverb", rel: "relativpronomen", dem: "demonstrativpronomen",
};
/** Rückmeldung zur falsch gewählten Wortart: die Probe dieser Art, angewendet auf das Wort */
const PROBE: Readonly<Record<Art, (w: string) => string>> = {
  n: (w) => `Kannst du „${w}“ hier wie den Namen einer Sache mit „der“, „die“ oder „das“ verbinden? Prüfe das im Satz.`,
  v: (w) => `Passt sich „${w}“ in diesem Satz an, wenn eine andere Person handelt oder die Zeit wechselt? Probiere es aus.`,
  a: (w) => `Sagt „${w}“, wie jemand oder etwas ist, und lässt es sich steigern? Mache die Probe.`,
  ar: (w) => `Begleitet „${w}“ hier ein Ding, das danach genannt wird? Schau dir die Wörter dahinter an.`,
  pp: (w) => `Steht „${w}“ für eine Person oder Sache, sodass du auch einen Namen einsetzen könntest? Probiere es.`,
  po: (w) => `Zeigt „${w}“, wem etwas gehört? Frage „Wessen?“ und prüfe die Antwort.`,
  pr: (w) => `Kannst du direkt nach „${w}“ eine Gruppe wie „dem Tisch“ oder „den Tisch“ sagen? Probiere es.`,
  k: (w) => `Verbindet „${w}“ zwei Wörter, Satzteile oder Sätze? Schau, was links und rechts davon steht.`,
  av: (w) => `Sagt „${w}“ allein, wann, wo oder wie oft etwas geschieht, und bleibt dabei immer gleich? Prüfe das.`,
  rel: (w) => `Leitet „${w}“ hier einen Nebensatz ein, der ein Wort davor näher beschreibt? Schau, was davor steht.`,
  dem: (w) => `Weist „${w}“ hier allein auf etwas hin, sodass du „dieses“ einsetzen könntest? Probiere es.`,
};
const ERKLAERUNG: Readonly<Record<Art, string>> = {
  n: "Nomen benennen Lebewesen, Dinge oder Gedachtes, haben einen Artikel und werden großgeschrieben.",
  v: "Verben sagen, was jemand tut oder was geschieht, und ändern sich mit Person und Zeit.",
  a: "Adjektive sagen, wie jemand oder etwas ist, und lassen sich meist steigern.",
  ar: "Artikel begleiten ein Nomen und zeigen Geschlecht, Zahl und Fall.",
  pp: "Personalpronomen wie „ich“, „du“ oder „ihnen“ stehen für Personen oder Sachen.",
  po: "Possessivpronomen wie „mein“ oder „unser“ zeigen, wem etwas gehört.",
  pr: "Präpositionen wie „auf“ oder „mit“ stehen vor einer Wortgruppe und bestimmen ihren Fall.",
  k: "Konjunktionen wie „und“ oder „weil“ verbinden Wörter oder Sätze.",
  av: "Adverbien wie „heute“ oder „dort“ geben Umstände an und werden nicht gebeugt.",
  rel: "Ein Relativpronomen leitet einen Nebensatz ein, der ein Nomen davor näher beschreibt.",
  dem: "Ein Demonstrativpronomen weist auf etwas hin. Es steht allein oder vor einem Nomen.",
};

const code = (art: Art) => `${SCHLUESSEL[art]}-gewaehlt`;

const satzMit = (tokens: readonly Token[], stelle: number) =>
  tokens.map((t, i) => `${t.vor}${i === stelle ? `**${t.wort}**` : t.wort}${t.nach}`).join(" ");

const STELLEN = SAETZE.flatMap((tokens) => tokens.flatMap((t, stelle) => (t.art ? [{ tokens, stelle, wort: t.wort, art: t.art }] : [])));

const tippsBestimmen = (w: string) => drei(
  "Überlege, was das Wort in diesem Satz tut: benennen, handeln, beschreiben, begleiten, vertreten oder verbinden?",
  "Mache Proben: „der, die, das“ davorsetzen, die Person wechseln, steigern, durch einen Namen ersetzen.",
  `Schau dir an, was direkt vor und nach „${w}“ steht und wie das Wort dazu passt.`,
);

/** eigene Tipps, wo Artikelprobe und Steigern nicht helfen */
const tippsDas = (w: string) => drei(
  "Lies den ganzen Satz und achte darauf, was vor und nach dem Wort steht.",
  "Schau, ob ein Komma davor steht, und probiere an der Stelle „dieses“ und „welches“ aus.",
  `Prüfe: Begleitet „${w}“ ein Nomen dahinter, meint es eines davor, oder keines von beiden?`,
);
const tippsPronomen = (w: string) => drei(
  "Überlege, ob das Wort jemanden vertritt, ein Nomen begleitet oder vor einer Wortgruppe steht.",
  "Mache Proben: durch einen Namen ersetzen, „Wessen?“ fragen, auf das folgende Wort achten.",
  `Schau dir an, was direkt nach „${w}“ kommt und ob „${w}“ auch ohne dieses Wort auskäme.`,
);

function bestimmen(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const artenStufe: Art[] = stufe === 1 ? ["n", "v", "a", "ar", "pp", "pr"] : ["n", "v", "a", "ar", "pp", "po", "pr", "k", "av"];
  let satz: string, w: string, art: Art, zurWahl: Art[];
  if (stufe < 3) {
    art = rng.pick(artenStufe);
    const s = rng.pick(STELLEN.filter((x) => x.art === art));
    satz = satzMit(s.tokens, s.stelle);
    w = s.wort;
    zurWahl = artenStufe;
  } else {
    const g = rng.pick(GLEICHE_FORM);
    satz = g.satz;
    w = g.wort;
    art = g.art;
    zurWahl = [...g.wahl];
  }
  const anzahl = stufe === 1 ? 2 : 3;
  const ablenker = rng.auswahl(zurWahl.filter((a) => a !== art), anzahl).map((a) => ({ text: NAME[a], fehlercode: code(a), hinweis: PROBE[a](w) }));
  const kopf = kopfVon("de6-wortart-bestimmen", ORT, seed, {
    titel: "Welche Wortart ist das?",
    auftrag: "Bestimme die Wortart des fett gedruckten Wortes.",
    tipps: stufe === 3 && zurWahl.includes("dem") ? tippsDas(w) : stufe === 3 && zurWahl.includes("po") ? tippsPronomen(w) : tippsBestimmen(w),
    erklaerung: `„${w}“ ist hier ein ${NAME[art]}${art === "pr" ? " (Verhältniswort)" : ""}. ${ERKLAERUNG[art]}`.replace("ist hier ein Präposition", "ist hier eine Präposition").replace("ist hier ein Konjunktion", "ist hier eine Konjunktion"),
  });
  return auswahl(rng, kopf, NAME[art], ablenker, { reiz: { art: "text", text: satz, sprache: "de" } });
}

// ---------------------------------------------------------------- Sortierkörbe

const KORB_HINWEIS: Readonly<Record<string, (w: string) => string>> = {
  Nomen: (w) => `Ist „${w}“ der Name einer Sache, eines Lebewesens oder eines Gefühls? Prüfe auch, ob sich das Wort mit „ich“, „du“, „er“ verändern lässt.`,
  Verb: (w) => `Ändert sich „${w}“ mit der Person, wenn jemand anderes handelt? Probiere es aus.`,
  Adjektiv: (w) => `Sagt „${w}“, wie etwas ist, und lässt es sich steigern? Mache die Probe.`,
  Pronomen: (w) => `Steht „${w}“ anstelle eines Namens? Prüfe auch, ob das Wort zeigt, wem etwas gehört.`,
  "Präposition": (w) => `Kann direkt nach „${w}“ eine Gruppe wie „dem Tisch“ folgen? Probiere es.`,
  Konjunktion: (w) => `Verbindet „${w}“ zwei Sätze miteinander? Baue einen Beispielsatz.`,
  Adverb: (w) => `Antwortet „${w}“ allein auf eine Frage wie „Wann?“ bzw. „Wo?“? Prüfe das.`,
};
/** Stufe 3: dasselbe Wort kann je nach Gruppe eine andere Wortart sein, deshalb spricht der Hinweis über die Gruppe */
const GRUPPEN_HINWEIS: Readonly<Record<string, (w: string, gruppe: string) => string>> = {
  Nomen: (w, g) => `Benennt „${w}“ in „${g}“ eine Sache, ein Lebewesen oder etwas Gedachtes? Achte auf die Wörter davor.`,
  Verb: (w, g) => `Handelt in „${g}“ jemand, und passt sich „${w}“ an diese Person an? Lies die ganze Gruppe.`,
  Adjektiv: (w, g) => `Folgt in „${g}“ nach „${w}“ noch ein Wort, das dadurch genauer beschrieben wird? Prüfe das.`,
};
const grosswort = (gruppe: string) => /\p{Lu}{2,}/u.exec(gruppe)![0];
const KORB_CODE: Readonly<Record<string, string>> = {
  Nomen: "korb-nomen", Verb: "korb-verb", Adjektiv: "korb-adjektiv", Pronomen: "korb-pronomen",
  "Präposition": "korb-praeposition", Konjunktion: "korb-konjunktion", Adverb: "korb-adverb",
};

function sortieren(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const namen = stufe === 2 ? ["Pronomen", "Präposition", "Konjunktion", "Adverb"] : ["Nomen", "Verb", "Adjektiv"];
  // Stufe 1 ganz in Großbuchstaben, sonst verrät die Großschreibung die Nomen
  const karten = namen.flatMap((korb) => rng.auswahl(WOERTER[stufe === 3 ? "kontext" : "einzeln"][korb], 2)
    .map((text) => ({ text: stufe === 1 ? text.toLocaleUpperCase("de") : text, korb })));
  const falsch = karten.flatMap((k) => namen.filter((n) => n !== k.korb).map((n) => ({ text: k.text, korb: n, fehlercode: KORB_CODE[n], hinweis: stufe === 3 ? GRUPPEN_HINWEIS[n](grosswort(k.text), k.text) : KORB_HINWEIS[n](k.text) })));
  const kopf = kopfVon("de6-wortart-sortieren", ORT, seed, {
    titel: "Wortarten sortieren",
    auftrag: stufe === 3 ? "Sortiere nach der Wortart des Wortes in GROSSBUCHSTABEN." : stufe === 1 ? "Alle Wörter stehen in Großbuchstaben. Sortiere jedes in den Korb seiner Wortart." : "Sortiere jedes Wort in den Korb seiner Wortart.",
    tipps: stufe === 2
      ? drei(
        "Bilde zu jedem Wort im Kopf einen kurzen Satz.",
        "Frage dich im Satz: Vertritt das Wort jemanden, steht es vor einer Wortgruppe, verbindet es oder nennt es Umstände?",
        `Beginne mit „${karten[0].text}“ und setze es in einen Satz über deinen Schultag ein.`,
      )
      : drei(
        stufe === 3 ? "Dasselbe Wort kann zu verschiedenen Wortarten gehören. Lies immer die ganze Wortgruppe." : "Überlege bei jedem Wort: Benennt es etwas, sagt es, was jemand tut, oder wie etwas ist?",
        "Proben: Artikel davor setzen, die Person wechseln, steigern.",
        `Beginne mit „${karten[0].text}“ und mache alle drei Proben nacheinander.`,
      ),
    erklaerung: namen.map((n) => `${n}: ${karten.filter((k) => k.korb === n).map((k) => `„${k.text}“`).join(", ")}`).join("; ") + ".",
  });
  return koerbe(rng, kopf, namen, karten, { sprache: "de", falsch });
}

// ---------------------------------------------------------------- Wort im Satz finden

const FRAGE: Readonly<Partial<Record<Art, string>>> = {
  n: "das Nomen", v: "das Verb", a: "das Adjektiv", ar: "den Artikel", pp: "das Personalpronomen",
  po: "das Possessivpronomen", pr: "die Präposition", k: "die Konjunktion", av: "das Adverb",
};
/** was ein falsch gewähltes Wort im Satz tut */
const TUT: Readonly<Partial<Record<Art, string>>> = {
  n: "benennt etwas und hat einen Artikel", v: "ändert sich mit Person und Zeit", a: "sagt, wie jemand oder etwas ist",
  ar: "begleitet ein Nomen und zeigt sein Geschlecht", pp: "steht für eine Person oder Sache", po: "zeigt, wem etwas gehört",
  pr: "steht vor einer Wortgruppe und bestimmt ihren Fall", k: "verbindet Wörter oder Sätze", av: "nennt einen Umstand und bleibt unverändert",
};
/** Zusatzmarken (xa, xv …) schließen die Frage nach diesen Wortarten aus */
const SPERRT: Readonly<Record<string, readonly Art[]>> = { xa: ["a", "av"], xv: ["pr", "ar"], xz: ["pr", "av", "v"], xe: ["pp"], xx: ["av"], xd: ["ar", "a", "pp", "po"], xn: ["n"] };
const ARTEN_FINDEN: Readonly<Record<Level, readonly Art[]>> = { 1: ["n", "v", "a"], 2: ["ar", "pp", "po", "pr"], 3: ["a", "po", "pr", "k", "av"] };

function findbar(stufe: Level) {
  return SAETZE.flatMap((tokens) => ARTEN_FINDEN[stufe].flatMap((art) => {
    const treffer = tokens.filter((t) => t.art === art);
    if (treffer.length !== 1 || tokens.some((t) => t.sperre && SPERRT[t.sperre].includes(art))) return [];
    if (stufe === 3 ? tokens.length < 8 : tokens.length > 8) return [];
    return [{ tokens, art, wort: treffer[0].wort }];
  }));
}
const FINDBAR: Readonly<Record<Level, ReturnType<typeof findbar>>> = { 1: findbar(1), 2: findbar(2), 3: findbar(3) };

function finden(seed: number, stufe: Level) {
  const rng = zufall(seed);
  const art = rng.pick([...new Set(FINDBAR[stufe].map((x) => x.art))]);
  const f = rng.pick(FINDBAR[stufe].filter((x) => x.art === art));
  const satz = f.tokens.map((t) => `${t.vor}${t.wort}${t.nach}`).join(" ");
  const gesehen = new Set([f.wort.toLocaleLowerCase("de")]);
  const falsch = f.tokens.flatMap((t) => {
    const klein = t.wort.toLocaleLowerCase("de");
    if (gesehen.has(klein)) return [];
    gesehen.add(klein);
    return [{
      eingabe: t.wort,
      fehlercode: t.art ? `${SCHLUESSEL[t.art]}-abgeschrieben` : "anderes-wort",
      hinweis: `„${t.wort}“ ${t.art ? TUT[t.art] ?? "gehört zu einer anderen Wortart" : "gehört zu einer anderen Wortart"}. Gesucht ist aber ${FRAGE[art]}.`,
    }];
  });
  // weitere richtige Schreibweisen: Nomen mit Artikel, Verb mit „sich“
  const stelle = f.tokens.findIndex((t) => t.art === f.art);
  const weitere: string[] = [];
  if (f.art === "v" && f.tokens[stelle + 1]?.wort === "sich") weitere.push(`${f.wort} sich`);
  if (f.art === "n") {
    let i = stelle - 1;
    while (i >= 0 && f.tokens[i].art === "a") i--;
    const begleiter = f.tokens[i];
    if (begleiter?.art === "ar" || begleiter?.art === "po") {
      const gruppe = f.tokens.slice(i, stelle + 1).map((t) => t.wort).join(" ");
      const kurzform = `${begleiter.wort} ${f.wort}`;
      if (begleiter.art === "ar") weitere.push(kurzform);
      for (const eingabe of new Set([kurzform, gruppe])) {
        if (!weitere.includes(eingabe)) falsch.push({ eingabe, fehlercode: "wortgruppe-abgeschrieben", hinweis: "Schreibe nur das Nomen selbst, ohne die Wörter davor." });
      }
    }
  }
  const kopf = kopfVon("de6-wortart-finden", ORT, seed, {
    titel: "Finde das Wort",
    auftrag: `Lies den Satz. Schreibe ${FRAGE[art]} aus dem Satz ab.`,
    tipps: drei(
      `Überlege zuerst, woran du ${FRAGE[art]} erkennst.`,
      "Gehe Wort für Wort durch den Satz und mache bei jedem die Probe.",
      `Der Satz hat ${f.tokens.length} Wörter. Streiche zuerst alle, die du sicher einer anderen Wortart zuordnen kannst.`,
    ),
    erklaerung: `In diesem Satz ist „${f.wort}“ ${FRAGE[art]!.replace(/^den /, "der ")}. ${ERKLAERUNG[art]}`,
  });
  return wort(kopf, "de", [f.wort, ...weitere], { reiz: { art: "text", text: satz, sprache: "de" }, gross: false, falsch });
}

export const EINTRAEGE: readonly Katalogeintrag[] = [
  eintrag("de6-wortart-bestimmen", "S", ORT, "Welche Wortart ist das?", "Die Wortart eines markierten Wortes im Satz bestimmen.",
    { 1: "sechs Wortarten, drei zur Wahl", 2: "neun Wortarten, vier zur Wahl", 3: "gleiche Form, andere Wortart" }, bestimmen),
  eintrag("de6-wortart-sortieren", "Z", ORT, "Wortarten sortieren", "Wörter in Körbe nach ihrer Wortart sortieren.",
    { 1: "Nomen, Verben, Adjektive", 2: "Pronomen, Präpositionen, Konjunktionen, Adverbien", 3: "Wörter in Wortgruppen mit kniffliger Form" }, sortieren),
  eintrag("de6-wortart-finden", "W", ORT, "Finde das Wort", "Ein Wort einer bestimmten Wortart aus dem Satz abschreiben.",
    { 1: "Nomen, Verb, Adjektiv", 2: "Artikel, Pronomen, Präposition", 3: "lange Sätze: Adjektiv, Possessivpronomen, Präposition, Konjunktion, Adverb" }, finden),
];

const jeArt = (Object.keys(SCHLUESSEL) as Art[]).flatMap((a) => [[code(a), `${NAME[a]} gewählt`], [`${SCHLUESSEL[a]}-abgeschrieben`, `${NAME[a]} statt gesuchter Wortart`]]);

export const TAGS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(jeArt.map(([c, t]) => [c, t.length > 40 ? t.replace("statt gesuchter Wortart", "abgeschrieben") : t])),
  ...Object.fromEntries(Object.entries(KORB_CODE).map(([name, c]) => [c, `falsch als ${name} sortiert`])),
  "anderes-wort": "falsches Wort abgeschrieben",
  "wortgruppe-abgeschrieben": "ganze Wortgruppe abgeschrieben",
};
