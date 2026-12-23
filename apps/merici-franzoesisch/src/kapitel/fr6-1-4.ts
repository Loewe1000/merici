// Unterkapitel fr6-1-4: Wortschatz Schule und Familie (eigene Alltagswörter).
import type { AufgabeZ } from "@app/src/content/sprache/aufgaben";
import { drei, koerbe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { zufall } from "@app/src/content/sprache/zufall";
import { beginntMitVokal, eintrag, fehleingaben, kopf } from "./hilfen";

const ORT = "fr6-1-4";

type Gebiet = "schulsache" | "raum" | "familie" | "fach";

interface Wort {
  /** französisches Nomen ohne Artikel */
  fr: string;
  g: "m" | "f";
  /** deutsch mit Artikel */
  de: string;
  gebiet: Gebiet;
  /** typische Verwechslungen: [falsche Eingabe ohne Artikel, Hinweis] */
  nah: readonly (readonly [string, string])[];
  /** weitere richtige Schreibweisen */
  auch?: readonly string[];
  /** Mehrzahl der weiteren Schreibweisen, wenn nicht einfach ein s angehängt wird */
  auchMehrzahl?: readonly string[];
}
const w = (fr: string, g: "m" | "f", de: string, gebiet: Gebiet, nah: Wort["nah"], auch?: readonly string[], auchMehrzahl?: readonly string[]): Wort =>
  ({ fr, g, de, gebiet, nah, ...(auch ? { auch } : {}), ...(auchMehrzahl ? { auchMehrzahl } : {}) });

const WOERTER: readonly Wort[] = [
  w("livre", "m", "das Buch", "schulsache", [["book", "Das ist Englisch. Gesucht ist das französische Wort."], ["cahier", "Das ist zum Hineinschreiben. Gesucht ist etwas, das man liest."]]),
  w("cahier", "m", "das Heft", "schulsache", [["livre", "Darin liest man vor allem. Gesucht ist etwas, in das man selbst schreibt."], ["cayer", "In der Mitte steht ein h, das man nicht hört."]]),
  w("stylo", "m", "der Kuli", "schulsache", [["crayon", "Damit zeichnet man und kann radieren. Gesucht ist ein Stift mit Tinte."], ["stilo", "Prüfe den Buchstaben nach dem t."]], ["stylo à bille"], ["stylos à bille"]),
  w("crayon", "m", "der Bleistift", "schulsache", [["stylo", "Das schreibt mit Tinte. Gesucht ist der Stift, den man anspitzt."], ["craion", "Prüfe den Buchstaben nach dem a."]]),
  w("gomme", "f", "der Radiergummi", "schulsache", [["gome", "Hier fehlt ein doppelter Buchstabe."], ["gum", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("règle", "f", "das Lineal", "schulsache", [["ruler", "Das ist Englisch. Gesucht ist das französische Wort."], ["réegle", "Nach dem r steht nur ein Vokal."]]),
  w("trousse", "f", "das Federmäppchen", "schulsache", [["sac", "Das ist eine Tasche. Gesucht ist das Etui für die Stifte."], ["trouse", "Ein Buchstabe in der Mitte ist doppelt."]]),
  w("cartable", "m", "der Schulranzen", "schulsache", [["sac", "Das ist eine Tasche allgemein. Gesucht ist die Schultasche für Bücher und Hefte."], ["trousse", "Darin liegen Stifte. Gesucht ist die große Tasche für die Schule."]]),
  w("tableau", "m", "die Tafel", "schulsache", [["table", "Daran sitzt man. Gesucht ist das, woran vorne geschrieben wird."], ["tablo", "Das Wortende klingt wie o, wird aber mit drei Vokalen geschrieben."]]),
  w("chaise", "f", "der Stuhl", "schulsache", [["table", "Darauf sitzt man nicht. Gesucht ist das Möbelstück zum Sitzen."], ["chair", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("table", "f", "der Tisch", "schulsache", [["tableau", "Das hängt an der Wand. Gesucht ist das Möbelstück zum Arbeiten."], ["tisch", "Schreibe das französische Wort."]]),
  w("feutre", "m", "der Filzstift", "schulsache", [["stylo", "Das ist der Kuli. Gesucht ist der Stift mit weicher Spitze."], ["crayon", "Das ist der Stift zum Anspitzen. Gesucht ist der zum bunten Ausmalen mit Tinte."]]),
  w("colle", "f", "der Kleber", "schulsache", [["cole", "Ein Buchstabe in der Mitte ist doppelt."], ["glue", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("ordinateur", "m", "der Computer", "schulsache", [["computer", "Das ist Englisch. Französisch hat dafür ein eigenes Wort."], ["ordinateure", "Am Ende steht kein e."]], ["ordi"]),
  w("sac", "m", "die Tasche", "schulsache", [["bag", "Das ist Englisch. Gesucht ist das französische Wort."], ["cartable", "Das ist der Schulranzen. Gesucht ist das allgemeine Wort für Tasche."]]),
  w("feuille", "f", "das Blatt", "schulsache", [["fille", "Das ist ein Mädchen. Achte auf die Vokale in der Mitte."], ["feuile", "Ein Buchstabe ist doppelt."]]),
  w("classe", "f", "die Klasse", "raum", [["class", "Im Französischen endet das Wort anders als im Englischen."], ["klasse", "Schreibe das französische Wort mit c."]]),
  w("école", "f", "die Schule", "raum", [["classe", "Das ist die Klasse. Gesucht ist das ganze Gebäude mit allen Klassen."], ["school", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("cour", "f", "der Schulhof", "raum", [["cours", "Mit s am Ende heißt es Unterricht. Gesucht ist der Platz draußen."], ["court", "Das bedeutet kurz. Gesucht ist der Platz für die Pause."]], ["cour de récréation", "cour de récré"], ["cours de récréation", "cours de récré"]),
  w("cantine", "f", "die Mensa", "raum", [["cuisine", "Das ist die Küche. Gesucht ist der Raum zum Mittagessen in der Schule."], ["kantine", "Schreibe das Wort französisch, am Anfang mit c."]]),
  w("bibliothèque", "f", "die Bücherei", "raum", [["librairie", "Dort kauft man Bücher. Gesucht ist der Ort, an dem man sie leiht."], ["bibliotèque", "Nach dem t fehlt ein Buchstabe, den man nicht hört."]]),
  w("porte", "f", "die Tür", "raum", [["fenêtre", "Das ist das Fenster. Gesucht ist der Eingang."], ["porche", "Das ist ein Vordach. Gesucht ist das Teil, das man öffnet und schließt."]]),
  w("fenêtre", "f", "das Fenster", "raum", [["porte", "Das ist die Tür. Gesucht ist die Öffnung aus Glas."], ["window", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("mère", "f", "die Mutter", "familie", [["père", "Das ist ein Mann. Gesucht ist die Frau."], ["mer", "Das bedeutet Meer. Achte auf Akzent und Endung."]]),
  w("père", "m", "der Vater", "familie", [["mère", "Das ist eine Frau. Gesucht ist der Mann."], ["pair", "Sprich es ähnlich, aber schreibe es mit Akzent und e am Ende."]]),
  w("sœur", "f", "die Schwester", "familie", [["frère", "Das ist ein Junge. Gesucht ist das Mädchen."], ["sister", "Das ist Englisch. Gesucht ist das französische Wort."]], ["soeur"]),
  w("frère", "m", "der Bruder", "familie", [["sœur", "Das ist ein Mädchen. Gesucht ist der Junge."], ["freire", "Prüfe die Vokale in der Mitte."]]),
  w("grand-mère", "f", "die Großmutter", "familie", [["mère", "Das ist die Mutter. Die Oma ist eine Generation weiter."], ["grande mère", "Das Wort schreibt man mit Bindestrich und ohne e nach grand."]]),
  w("grand-père", "m", "der Großvater", "familie", [["père", "Das ist der Vater. Der Opa ist eine Generation weiter."], ["grand père", "Ein Zeichen verbindet die beiden Teile."]]),
  w("tante", "f", "die Tante", "familie", [["oncle", "Das ist ein Mann. Gesucht ist die Frau."], ["tant", "Am Ende fehlt ein Buchstabe."]]),
  w("oncle", "m", "der Onkel", "familie", [["tante", "Das ist eine Frau. Gesucht ist der Mann."], ["onkel", "Schreibe das französische Wort mit c."]]),
  w("cousine", "f", "die Cousine", "familie", [["cousin", "Das ist ein Junge. Die Form für ein Mädchen hat ein anderes Ende."], ["kusine", "Schreibe französisch, am Anfang mit c."]]),
  w("cousin", "m", "der Cousin", "familie", [["cousine", "Das ist ein Mädchen. Die Form für den Jungen ist kürzer."], ["kusin", "Schreibe französisch, am Anfang mit c."]]),
  w("fils", "m", "der Sohn", "familie", [["fille", "Das ist die Tochter. Gesucht ist der Sohn."], ["son", "Das ist Englisch. Gesucht ist das französische Wort."]]),
  w("fille", "f", "die Tochter", "familie", [["fils", "Das ist der Sohn. Gesucht ist die Tochter."], ["file", "Ein Buchstabe in der Mitte ist doppelt."]]),
  w("famille", "f", "die Familie", "familie", [["family", "Das ist Englisch. Gesucht ist das französische Wort."], ["familie", "Französisch schreibt das Wort mit doppeltem l."]]),
  w("bébé", "m", "das Baby", "familie", [["baby", "Französisch schreibt dieses Wort anders, mit Akzenten."], ["bébée", "Am Ende steht ein Buchstabe zu viel."]]),
  w("musique", "f", "die Musik", "fach", [["music", "Das ist Englisch. Gesucht ist das französische Wort."], ["musik", "Französisch schreibt das Ende anders."]]),
  w("sport", "m", "der Sport", "fach", [["sports", "Schreibe das Wort in der Einzahl."], ["gym", "Das heißt Turnen. Gesucht ist das Fach allgemein."]]),
  w("français", "m", "Französisch (Schulfach)", "fach", [["française", "Das Schulfach steht in der Grundform. Prüfe das Wortende."], ["france", "Das ist das Land. Gesucht ist die Sprache."]]),
  w("anglais", "m", "Englisch (Schulfach)", "fach", [["english", "Das ist Englisch. Gesucht ist das französische Wort."], ["anglai", "Am Ende fehlt ein Buchstabe, den man nicht hört."]]),
  w("allemand", "m", "Deutsch (Schulfach)", "fach", [["allemagne", "Das ist das Land. Gesucht ist die Sprache."], ["aleman", "Prüfe die Mitte und das Ende des Wortes."]]),
  w("histoire", "f", "Geschichte (Schulfach)", "fach", [["history", "Das ist Englisch. Gesucht ist das französische Wort."], ["istoire", "Am Anfang fehlt ein Buchstabe, den man nicht hört."]]),
  w("dessin", "m", "Zeichnen (Schulfach)", "fach", [["dessert", "Das ist der Nachtisch. Gesucht ist das Fach mit Stiften und Farben."], ["desin", "Ein Buchstabe ist doppelt."]]),
  w("géographie", "f", "Erdkunde (Schulfach)", "fach", [["géografie", "Der F-Laut wird hier mit zwei Buchstaben geschrieben."], ["geography", "Das ist Englisch. Gesucht ist das französische Wort."]]),
];

const artikel = (x: Wort) => (beginntMitVokal(x.fr) ? "l’" : x.g === "m" ? "le" : "la");
const mitArtikel = (x: Wort, stamm = x.fr) => (artikel(x) === "l’" ? `l’${stamm}` : `${artikel(x)} ${stamm}`);

/** französische Wörter, mit denen man die gesuchten verwechseln kann */
const ECHTE_WOERTER: ReadonlySet<string> = new Set([
  ...WOERTER.map((x) => x.fr), "mer", "librairie", "cuisine", "cours", "court", "porche", "dessert", "gym", "france", "allemagne",
]);
const ENGLISCH: ReadonlySet<string> = new Set(["book", "gum", "ruler", "chair", "glue", "computer", "bag", "school", "window", "sister", "son", "family", "baby", "music", "english", "history", "geography", "class"]);
const nahCode = (eingabe: string) => (ENGLISCH.has(eingabe) ? "englisches-wort" : ECHTE_WOERTER.has(eingabe) ? "wort-verwechselt" : "schreibweise-falsch");

// ---------------------------------------------------------------- Z: Wort und Bedeutung

/** Familienwörter mit Beschreibung auf Französisch */
const VERWANDTE: readonly (readonly [string, string])[] = [
  ["la mère de ma mère", "ma grand-mère"], ["le père de mon père", "mon grand-père"], ["le frère de ma mère", "mon oncle"], ["la sœur de mon père", "ma tante"],
  ["le fils de mon oncle", "mon cousin"], ["la fille de ma tante", "ma cousine"], ["les parents de mes parents", "mes grands-parents"], ["ma mère et mon père", "mes parents"],
];

const AEHNLICH: Readonly<Record<Gebiet, string>> = {
  schulsache: "Denk daran, was man damit im Unterricht macht.",
  raum: "Denk daran, an welchen Ort in der Schule das Wort gehört.",
  familie: "Überlege, ob es um eine Frau oder einen Mann geht.",
  fach: "Manche Fächer klingen ähnlich wie auf Deutsch oder Englisch.",
};

function wortZuordnen(seed: number, stufe: 1 | 2 | 3): AufgabeZ {
  const rng = zufall(seed);
  if (stufe === 3) {
    const wahl = rng.auswahl(VERWANDTE, 4);
    const paare = wahl.map(([links, rechts]) => ({ links, rechts }));
    const falsch = paare.flatMap((p, i) => paare.flatMap((q, j) => (i === j ? [] : [{
      links: p.links, rechts: q.rechts, fehlercode: "verwandtschaft-verwechselt",
      hinweis: "Zerlege die Beschreibung: Wessen Familienmitglied ist gemeint, und ist es eine Frau oder ein Mann?",
    }])));
    const erstes = rng.pick(wahl)[0];
    return zuordnen(rng, kopf("fr6-wort-zuordnen", ORT, "Wörter verbinden", seed, {
      auftrag: "Wer ist gemeint? Verbinde jede Beschreibung mit dem Wort.",
      tipps: drei(
        "Lies jede Beschreibung von hinten nach vorne: Von wem ist die Rede?",
        `Nimm „${erstes}“: Übersetze zuerst das letzte Wort, dann das erste Nomen.`,
        "Vorne zeigt le oder la, ob ein Mann oder eine Frau gesucht ist; les oder „et“ heißt mehrere. Hinter de steht, von wem aus man schaut.",
      ),
      erklaerung: `Richtig ist: ${wahl.map(([a, b]) => `${a} → ${b}`).join(", ")}.`,
    }), paare, { sprache: "fr", koepfe: ["Beschreibung", "Familienwort"], falsch });
  }
  const gruppe: readonly Gebiet[] = stufe === 1 ? ["schulsache"] : ["familie", "raum"];
  const wahl = rng.auswahl(WOERTER.filter((x) => gruppe.includes(x.gebiet)), 4);
  const paare = wahl.map((x) => ({ links: mitArtikel(x), rechts: x.de }));
  const falsch = wahl.flatMap((x, i) => wahl.flatMap((_, j) => (i === j ? [] : [{
    links: paare[i].links, rechts: paare[j].rechts, fehlercode: "wort-verwechselt", hinweis: `Sprich „${paare[i].links}“ laut aus. ${AEHNLICH[x.gebiet]}`,
  }])));
  const erstes = rng.pick(paare).links;
  return zuordnen(rng, kopf("fr6-wort-zuordnen", ORT, "Wörter verbinden", seed, {
    auftrag: "Was bedeutet was? Verbinde.",
    tipps: drei(
      "Beginne mit den Wörtern, die du sicher kennst.",
      "Manche französischen Wörter ähneln deutschen oder englischen Wörtern. Sprich sie laut aus.",
      `Schau dir „${erstes}“ an: Wo hast du dieses Wort schon gehört, und wovon war da die Rede?`,
    ),
    erklaerung: `Richtig ist: ${paare.map((p) => `${p.links} = ${p.rechts}`).join(", ")}.`,
  }), paare, { sprache: "fr", koepfe: ["Französisch", "Deutsch"], falsch });
}

// ---------------------------------------------------------------- Z: Sortierkörbe

const KORB: Readonly<Record<Gebiet, string>> = { schulsache: "Schulsachen", raum: "Orte", familie: "Familie", fach: "Schulfächer" };

const KORB_HINWEIS: Readonly<Record<Gebiet, string>> = {
  schulsache: "Kann man das in die Hand nehmen oder daran arbeiten?",
  raum: "Ist das ein Ort, an den man gehen kann?",
  familie: "Ist das jemand, der zu deiner Familie gehört?",
  fach: "Ist das etwas, das als Unterricht im Stundenplan steht?",
};

/** nicht eindeutig einem Korb zuzuordnen (Teil eines Gebäudes, auch ein Ding) */
const NICHT_SORTIEREN: ReadonlySet<string> = new Set(["porte", "fenêtre", "dessin"]);

function wortSortieren(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const gebiete: readonly Gebiet[] = stufe === 1 ? ["schulsache", "familie"] : stufe === 2 ? ["schulsache", "familie", "fach"] : ["schulsache", "raum", "familie", "fach"];
  const proKorb = stufe === 1 ? 3 : stufe === 2 ? 3 : 2;
  const karten = gebiete.flatMap((geb) => rng.auswahl(WOERTER.filter((x) => x.gebiet === geb && !NICHT_SORTIEREN.has(x.fr)), proKorb).map((x) => ({ text: mitArtikel(x), korb: KORB[geb], geb })));
  const falsch = karten.flatMap((k) => gebiete.filter((g) => KORB[g] !== k.korb).map((g) => ({
    text: k.text, korb: KORB[g], fehlercode: "thema-verwechselt",
    hinweis: `Überlege, was „${k.text}“ auf Deutsch bedeutet. ${KORB_HINWEIS[g]}`,
  })));
  const [a, b] = rng.auswahl(karten, 2);
  return koerbe(rng, kopf("fr6-wort-sortieren", ORT, "Wörter nach Themen sortieren", seed, {
    auftrag: "Wohin gehört jedes Wort? Sortiere.",
    tipps: drei(
      "Übersetze jedes Wort zuerst in Gedanken.",
      `Was ist „${a.text}“: ein Ding, ein Ort, ein Mensch oder ein Unterricht?`,
      `Lies „${b.text}“ laut. An welches deutsche oder englische Wort erinnert es dich, und wann hast du es im Unterricht gehört?`,
    ),
    erklaerung: `Richtig ist: ${gebiete.map((g) => `${KORB[g]}: ${karten.filter((k) => k.geb === g).map((k) => k.text).join(", ")}`).join("; ")}.`,
  }), gebiete.map((g) => KORB[g]), karten.map(({ text, korb }) => ({ text, korb })), { sprache: "fr", falsch });
}

// ---------------------------------------------------------------- W: Wort schreiben

const PERSONENWOERTER = WOERTER.filter((x) => x.gebiet !== "fach");

function wortSchreiben(seed: number, stufe: 1 | 2 | 3) {
  const rng = zufall(seed);
  const x = rng.pick(stufe === 1 ? WOERTER.filter((y) => y.gebiet !== "fach") : stufe === 2 ? WOERTER : PERSONENWOERTER.filter((y) => !y.fr.endsWith("s") && !y.fr.endsWith("u") && !y.fr.includes("-")));
  const art = artikel(x);
  const stamm = x.fr;
  const andererArtikel = x.g === "m" ? "la" : "le";
  const schreibweisen = [stamm, ...(x.auch ?? [])];
  const tippBuchstaben = `Das französische Wort beginnt mit „${stamm.slice(0, 1)}“ und hat ${[...stamm].length} Zeichen.`;

  if (stufe === 3) {
    const plural = `les ${stamm}s`;
    const mehrzahlen = [`${stamm}s`, ...(x.auchMehrzahl ?? (x.auch ?? []).map((s) => `${s}s`))];
    const loesungen = mehrzahlen.map((s) => `les ${s}`);
    const einzahl = `die Mehrzahl von „${x.de}“`;
    const k = kopf("fr6-wort-schreiben", ORT, "Wörter schreiben", seed, {
      auftrag: "Schreibe die Mehrzahl mit dem bestimmten Artikel auf Französisch.",
      tipps: drei("Schreibe zuerst das Wort in der Einzahl, dann denk an die Mehrzahl.", `Überlege: Wie heißt „${x.de}“ auf Französisch mit Artikel?`, "Der Artikel und das Nomen ändern sich beide: Nimm den Artikel der Mehrzahl und das übliche Mehrzahlzeichen am Ende."),
      erklaerung: `„${x.de}“ heißt ${mitArtikel(x)}. In der Mehrzahl: ${plural}.`,
    });
    return wort(k, "fr", loesungen, {
      reiz: { art: "text", sprache: "de", text: `${einzahl[0].toUpperCase()}${einzahl.slice(1)}` },
      falsch: fehleingaben(loesungen, [
        ...schreibweisen.map((s) => [`les ${s}`, "mehrzahl-s-fehlt", "Der Artikel passt. Dem Nomen fehlt noch das Zeichen der Mehrzahl."] as const),
        [`des ${stamm}s`, "artikelart-gewechselt", "Gesucht ist der bestimmte Artikel der Mehrzahl."],
        [`${art === "l’" ? "le" : art} ${stamm}s`, "artikel-nicht-angepasst", "Das Nomen steht in der Mehrzahl, der Artikel noch nicht."],
        [mitArtikel(x), "mehrzahl-uebersehen", "Das ist die Einzahl. Gefragt sind mehrere."],
        [`${stamm}s`, "artikel-fehlt", "Der Artikel fehlt. Schreibe ihn davor."],
      ]),
      hinweis: "Schreibe den Artikel der Mehrzahl und das Nomen mit Mehrzahlzeichen.",
    });
  }

  if (stufe === 2) {
    const loesungen = schreibweisen.map((s) => (art === "l’" ? `l’${s}` : `${art} ${s}`));
    const k = kopf("fr6-wort-schreiben", ORT, "Wörter schreiben", seed, {
      auftrag: "Schreibe das Wort mit bestimmtem Artikel auf Französisch.",
      tipps: drei("Überlege erst das französische Nomen, dann den Artikel dazu.", tippBuchstaben, `Ist das französische Nomen männlich oder weiblich? Hör genau hin, womit es beginnt.`),
      erklaerung: art === "l’" ? `${mitArtikel(x)}: Vor Selbstlaut oder stummem h steht l’.` : `„${stamm}“ ist ${x.g === "m" ? "männlich" : "weiblich"}, deshalb ${mitArtikel(x)}.`,
    });
    return wort(k, "fr", loesungen, {
      reiz: { art: "text", sprache: "de", text: x.de },
      falsch: fehleingaben(loesungen, [
        ...schreibweisen.map((s) => [s, "artikel-fehlt", "Das Nomen stimmt so weit. Schreibe noch den Artikel davor."] as const),
        ...(art === "l’"
          ? [[`le ${stamm}`, "elision-fehlt", "Vor diesem Anfangslaut wird der Artikel verkürzt."] as const, [`la ${stamm}`, "elision-fehlt", "Vor diesem Anfangslaut wird der Artikel verkürzt."] as const]
          : schreibweisen.map((s) => [`${andererArtikel} ${s}`, "genus-verwechselt", "Das Nomen passt. Prüfe noch einmal, ob es männlich oder weiblich ist."] as const)),
        [`${x.g === "m" ? "un" : "une"} ${stamm}`, "unbestimmt-statt-bestimmt", "Gesucht ist der bestimmte Artikel."],
        ...x.nah.map(([f, h]) => [`${art === "l’" ? "l’" : `${art} `}${f}`, nahCode(f), h] as const),
        ...x.nah.map(([f, h]) => [f, nahCode(f), h] as const),
      ]),
      hinweis: "Prüfe das Nomen und den Artikel davor.",
    });
  }

  const k = kopf("fr6-wort-schreiben", ORT, "Wörter schreiben", seed, {
    auftrag: "Schreibe das Wort auf Französisch. Der Artikel steht schon da.",
    tipps: drei("Denk daran, wann du dieses Wort im Unterricht gehört hast.", `Sprich „${x.de}“ in Gedanken und erinnere dich an das französische Wort mit dem Artikel „${art}“.`, tippBuchstaben),
    erklaerung: `„${x.de}“ heißt auf Französisch ${mitArtikel(x)}.`,
  });
  return wort(k, "fr", schreibweisen, {
    reiz: { art: "text", sprache: "de", text: x.de },
    vor: art,
    falsch: fehleingaben(schreibweisen, [
      ...x.nah.map(([f, h]) => [f, nahCode(f), h] as const),
      ...schreibweisen.map((s) => [`${art === "l’" ? "l’" : `${art} `}${s}`, "artikel-doppelt", "Der Artikel steht schon davor. Schreibe nur das Nomen."] as const),
      [`${stamm}s`, "einzahl-als-mehrzahl", "Gesucht ist ein einzelnes Ding oder eine einzelne Person. Prüfe das Wortende."],
    ]),
    hinweis: "Überlege noch einmal, wie das Wort auf Französisch heißt, und schreibe es ohne Artikel.",
  });
}

export const EINTRAEGE_4: readonly Katalogeintrag[] = [
  eintrag({ id: "fr6-wort-zuordnen", format: "Z", ort: ORT, titel: "Wörter verbinden", beschreibung: "Du verbindest Wörter mit ihrer Bedeutung.",
    stufen: { 1: "Schulsachen", 2: "Familie und Schule", 3: "Verwandte beschreiben" } }, wortZuordnen),
  eintrag({ id: "fr6-wort-sortieren", format: "Z", ort: ORT, titel: "Wörter nach Themen sortieren", beschreibung: "Du sortierst Wörter in Körbe.",
    stufen: { 1: "zwei Körbe", 2: "drei Körbe", 3: "vier Körbe" } }, wortSortieren),
  eintrag({ id: "fr6-wort-schreiben", format: "W", ort: ORT, titel: "Wörter schreiben", beschreibung: "Du schreibst die Wörter auf Französisch.",
    stufen: { 1: "Artikel ist gegeben", 2: "mit Artikel", 3: "Mehrzahl mit Artikel" } }, wortSchreiben),
];
