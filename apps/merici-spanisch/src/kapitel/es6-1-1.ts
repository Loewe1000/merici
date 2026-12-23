// Unterkapitel es6-1-1: Artikel und Plural
import { auswahl, drei, koerbe, wort, type Kopf } from "@app/src/content/sprache/bau";
import type { AufgabeC, FalschWort } from "@app/src/content/sprache/aufgaben";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import { eintrag, falschListe } from "./es6-1-gemeinsam";

const ORT = "es6-1-1";

export const TAGS_1: Readonly<Record<string, string>> = {
  "genus-verwechselt": "Männlich und weiblich verwechselt",
  "numerus-artikel": "Artikel in falscher Zahl",
  "ausnahme-genus": "Ausnahme beim Geschlecht",
  "plural-fehlt": "Mehrzahl nicht gebildet",
  "plural-nur-s": "Nur s statt es",
  "plural-es-nach-vokal": "es nach einem Vokal",
  "plural-z": "z nicht zu c geändert",
  "plural-akzent": "Akzent in der Mehrzahl",
  "artikel-fehlt": "Artikel vergessen",
};

type Genus = "m" | "f";
interface Nomen { sg: string; pl: string; g: Genus }
const n = (liste: string): Nomen[] => liste.split(", ").map((e) => { const [g, sg, pl] = e.split(" "); return { g: g as Genus, sg, pl }; });

/** regelmäßig: -o männlich, -a weiblich */
const REGEL = n("m libro libros, m cuaderno cuadernos, m gato gatos, m perro perros, m niño niños, m chico chicos, m bolígrafo bolígrafos, m vaso vasos, m plato platos, m teléfono teléfonos, m abuelo abuelos, m armario armarios, m bocadillo bocadillos, m globo globos, m zapato zapatos, m caballo caballos, f mesa mesas, f silla sillas, f casa casas, f niña niñas, f chica chicas, f mochila mochilas, f regla reglas, f ventana ventanas, f puerta puertas, f pizarra pizarras, f goma gomas, f manzana manzanas, f taza tazas, f cama camas, f pelota pelotas, f planta plantas");
/** mit Regel erkennbar: -or männlich, -ión und -dad weiblich */
const ENDUNG = n("m profesor profesores, m ordenador ordenadores, m tractor tractores, m actor actores, m pintor pintores, m doctor doctores, m color colores, m rotulador rotuladores, m monitor monitores, m director directores, m tambor tambores, m motor motores, f habitación habitaciones, f estación estaciones, f ciudad ciudades, f universidad universidades, f televisión televisiones, f canción canciones, f lección lecciones, f conversación conversaciones, f actividad actividades, f invitación invitaciones, f dirección direcciones, f excursión excursiones, m escritor escritores, f tradición tradiciones");

const artikel = (g: Genus, mehr: boolean, bestimmt: boolean) =>
  bestimmt ? (g === "m" ? (mehr ? "los" : "el") : mehr ? "las" : "la") : g === "m" ? (mehr ? "unos" : "un") : mehr ? "unas" : "una";
const BEST = ["el", "la", "los", "las"];
const UNBEST = ["un", "una", "unos", "unas"];
const lage = (a: string) => ({ g: (["el", "los", "un", "unos"].includes(a) ? "m" : "f") as Genus, mehr: ["los", "las", "unos", "unas"].includes(a) });

/** Wörter auf -z und -ón (nicht -ión): Die Endung sagt nichts über das Geschlecht. */
const ohneRegel = (sg: string) => /z$|[^i]ón$/.test(sg);
const keineRegel = (nomen: string) => `Bei „${nomen}“ hilft die Endung nicht. Denk daran, wie du das Wort mit Artikel gelernt hast.`;

function artikelHinweis(falsch: string, richtig: string, nomen: string, ausnahme: boolean) {
  const f = lage(falsch);
  const r = lage(richtig);
  if (f.mehr !== r.mehr) {
    return { text: falsch, fehlercode: "numerus-artikel", hinweis: f.mehr ? `„${falsch}“ steht vor einer Mehrzahl. Schau, ob „${nomen}“ eine oder mehrere meint.` : `„${falsch}“ steht vor der Einzahl. Achte auf das Ende von „${nomen}“.` };
  }
  return {
    text: falsch,
    fehlercode: ausnahme ? "ausnahme-genus" : "genus-verwechselt",
    hinweis: ausnahme
      ? `Die Endung von „${nomen}“ führt hier in die Irre. Denk an die Ausnahmen beim Geschlecht.`
      : ohneRegel(nomen)
        ? keineRegel(nomen)
        : `„${falsch}“ steht bei ${f.g === "m" ? "männlichen" : "weiblichen"} Wörtern. Schau dir die Endung von „${nomen}“ an.`,
  };
}

const regelText = (nom: Nomen, mehr: boolean, ausnahme: boolean) => {
  const wortform = mehr ? nom.pl : nom.sg;
  const geschlecht = nom.g === "m" ? "männlich" : "weiblich";
  const zahl = mehr ? "Mehrzahl" : "Einzahl";
  return `„${wortform}“ ist ${geschlecht}${ausnahme ? ", eine Ausnahme zur Endung," : ""} und steht in der ${zahl}.`;
};

/** Ausnahmen mit eigenem Satz (___ = Artikel), bestimmt oder unbestimmt */
interface Ausnahme { satz: string; wortform: string; art: string }
const AUSNAHMEN: Ausnahme[] = ([
  ["Hoy es ___ día bonito.", "día", "un"], ["¿Cuál es ___ día de tu fiesta?", "día", "el"], ["En verano hay ___ días muy largos.", "días", "unos"], ["Me gustan ___ días de sol.", "días", "los"],
  ["Levanta ___ mano, por favor.", "mano", "la"], ["Me lavo ___ manos antes de comer.", "manos", "las"], ["Necesito ___ mano para llevar la caja.", "mano", "una"],
  ["En la pared hay ___ mapa de España.", "mapa", "un"], ["Mira ___ mapa de la ciudad.", "mapa", "el"], ["La profesora tiene ___ mapas viejos.", "mapas", "unos"], ["¿Dónde están ___ mapas?", "mapas", "los"],
  ["Tengo ___ foto de mi perro.", "foto", "una"], ["Mira ___ foto de la clase.", "foto", "la"], ["En el libro hay ___ fotos antiguas.", "fotos", "unas"], ["¿Dónde están ___ fotos del viaje?", "fotos", "las"],
  ["Mi tío tiene ___ moto roja.", "moto", "una"], ["Aquí está ___ moto de Lucas.", "moto", "la"], ["En la calle hay ___ motos nuevas.", "motos", "unas"],
  ["Tengo ___ problema con el ordenador.", "problema", "un"], ["___ problema es muy fácil.", "problema", "El"], ["Hoy hacemos ___ problemas de matemáticas.", "problemas", "unos"],
  ["El gato duerme en ___ sofá.", "sofá", "el"], ["En el salón hay ___ sofá verde.", "sofá", "un"], ["Marte es ___ planeta rojo.", "planeta", "un"], ["Conozco ___ planetas.", "planetas", "los"],
  ["El español es ___ idioma bonito.", "idioma", "un"], ["Amira habla ___ idiomas de su familia.", "idiomas", "los"], ["___ clima de aquí es frío.", "clima", "El"],
  ["En la cocina hay ___ radio pequeña.", "radio", "una"], ["___ radio de mi abuela es vieja.", "radio", "La"],
] as const).map(([satz, wortform, art]) => ({ satz, wortform, art }));

const artikelWaehlen = eintrag(
  "es6-artikel-waehlen", "S", ORT, "Welcher Artikel?", "Du wählst den passenden Artikel zum Nomen.",
  ["el, la, los, las vor Wörtern auf -o und -a", "un, una, unos, unas, auch vor -or, -ión und -dad", "Ausnahmen beim Geschlecht"],
  (rng, stufe, kopf) => {
    let satz: string, nomen: Nomen | null = null, wortform: string, richtig: string, erklaerung: string;
    if (stufe === 3) {
      // erst den Artikel wählen, dann den Satz: so kommt jede Lösung etwa gleich oft
      const bestimmt = rng.next() < 0.5;
      const ziel = rng.pick(bestimmt ? BEST : UNBEST);
      const a = rng.pick(AUSNAHMEN.filter((x) => x.art.toLowerCase() === ziel));
      satz = a.satz; wortform = a.wortform; richtig = a.art;
      const l = lage(a.art.toLowerCase());
      erklaerung = `„${a.art.toLowerCase()} ${a.wortform}“: Das Wort ist ${l.g === "m" ? "männlich" : "weiblich"}, obwohl die Endung etwas anderes vermuten lässt. Es steht in der ${l.mehr ? "Mehrzahl" : "Einzahl"}.`;
    } else {
      const g: Genus = rng.pick(["m", "f"]);
      const mehr = rng.next() < 0.5;
      const quelle = stufe === 1 ? REGEL : rng.next() < 0.5 ? REGEL : ENDUNG;
      nomen = rng.pick(quelle.filter((x) => x.g === g));
      wortform = mehr ? nomen.pl : nomen.sg;
      richtig = artikel(g, mehr, stufe === 1);
      satz = stufe === 1
        ? rng.pick([`¿Dónde ${mehr ? "están" : "está"} ___ ${wortform}?`, `Aquí ${mehr ? "están" : "está"} ___ ${wortform}.`, `Allí ${mehr ? "están" : "está"} ___ ${wortform}.`])
        : ENDUNG.includes(nomen)
          // auch Begriffe wie Tradition oder Lektion: nur Rahmen, die zu jedem Wort passen
          ? rng.pick([`Hoy hablamos de ___ ${wortform}.`, `En el texto hay ___ ${wortform}.`, `En clase hablamos de ___ ${wortform}.`])
          : rng.pick([`En el dibujo hay ___ ${wortform}.`, `En la foto hay ___ ${wortform}.`, `En mi cuento hay ___ ${wortform}.`]);
      erklaerung = `${regelText(nomen, mehr, false)} Deshalb heißt es „${richtig} ${wortform}“.`;
    }
    const gross = richtig !== richtig.toLowerCase();
    const reihe = BEST.includes(richtig.toLowerCase()) ? BEST : UNBEST;
    const zeige = (a: string) => (gross ? a[0].toUpperCase() + a.slice(1) : a);
    const ablenker = reihe.filter((a) => a !== richtig.toLowerCase()).map((a) => {
      const h = artikelHinweis(a, richtig.toLowerCase(), wortform, stufe === 3);
      return { ...h, text: zeige(a) };
    });
    return auswahl(rng, kopf(
      "Welcher Artikel passt in die Lücke?",
      drei(
        `Schau dir das Nomen „${wortform}“ genau an.`,
        "Entscheide zuerst: eines oder mehrere? Danach: männlich oder weiblich?",
        stufe === 3 ? `Bei „${wortform}“ verrät die Endung das Geschlecht nicht sicher. Erinnere dich an die Ausnahmen.` : `Die Endung von „${wortform}“ zeigt dir Zahl und Geschlecht.`,
      ),
      erklaerung,
    ), richtig, ablenker, { reiz: { art: "text", text: satz, sprache: "es" } });
  },
);

const AUSNAHME_NOMEN = n("m día días, f mano manos, m mapa mapas, f foto fotos, f moto motos, m problema problemas, m sofá sofás, m planeta planetas, m idioma idiomas, m clima climas, f radio radios, m tema temas");
const istAusnahme = (x: Nomen) => AUSNAHME_NOMEN.includes(x);

const artikelKoerbe = eintrag(
  "es6-artikel-koerbe", "Z", ORT, "Artikel sortieren", "Du sortierst Nomen nach ihrem Artikel.",
  ["el oder la", "el, la, los oder las", "el oder la, mit Ausnahmen"],
  (rng, stufe, kopf) => {
    let karten: { text: string; korb: string; ausnahme: boolean }[];
    let namen: string[];
    const karte = (x: Nomen, mehr: boolean) => ({ text: mehr ? x.pl : x.sg, korb: artikel(x.g, mehr, true), ausnahme: istAusnahme(x) });
    const nimm = (liste: readonly Nomen[], g: Genus, k: number) => rng.auswahl(liste.filter((x) => x.g === g), k);
    if (stufe === 1) {
      namen = ["el", "la"];
      karten = [...nimm(REGEL, "m", 3), ...nimm(REGEL, "f", 3)].map((x) => karte(x, false));
    } else if (stufe === 2) {
      namen = BEST;
      const m = nimm(REGEL, "m", 4);
      const f = nimm(REGEL, "f", 4);
      karten = [...m.slice(0, 2), ...f.slice(0, 2)].map((x) => karte(x, false)).concat([...m.slice(2), ...f.slice(2)].map((x) => karte(x, true)));
    } else {
      namen = ["el", "la"];
      karten = [...nimm(AUSNAHME_NOMEN, "m", 2), ...nimm(AUSNAHME_NOMEN, "f", 2), ...nimm(ENDUNG, "m", 1), ...nimm(ENDUNG, "f", 1), ...nimm(REGEL, "m", 1), ...nimm(REGEL, "f", 1)].map((x) => karte(x, false));
    }
    const falsch = karten.flatMap((k) => namen.filter((a) => a !== k.korb).map((a) => {
      const h = artikelHinweis(a, k.korb, k.text, k.ausnahme);
      return { text: k.text, korb: a, fehlercode: h.fehlercode, hinweis: h.hinweis };
    }));
    const liste = karten.map((k) => `${k.korb} ${k.text}`).join(", ");
    return koerbe(rng, kopf(
      "Lege jedes Nomen in den Korb mit seinem Artikel.",
      drei(
        `Lies zuerst alle Wörter, zum Beispiel „${karten[0].text}“, und achte auf ihr Ende.`,
        stufe === 2 ? "Trenne zuerst Einzahl und Mehrzahl. Danach entscheidest du männlich oder weiblich." : "Die Körbe unterscheiden männliche und weibliche Wörter.",
        stufe === 3 ? "Manche Wörter auf -a sind männlich und manche auf -o weiblich. Wörter auf -ión und -dad sind weiblich." : "Ein Wort auf -o ist hier männlich, ein Wort auf -a weiblich.",
      ),
      `Richtig ist: ${liste}. ${stufe === 3 ? "Meist gilt -o männlich und -a weiblich, aber es gibt Ausnahmen wie bei Tag, Hand und Landkarte." : "Meist sind Wörter auf -o männlich und Wörter auf -a weiblich."}`,
    ), namen, karten.map(({ text, korb }) => ({ text, korb })), { sprache: "es", falsch });
  },
);

// ------------------------------------------------------------ Plural

const KONSONANT = n("m profesor profesores, m papel papeles, m reloj relojes, m árbol árboles, m ordenador ordenadores, m color colores, m animal animales, m hotel hoteles, f ciudad ciudades, f universidad universidades, m doctor doctores, m actor actores, m pintor pintores, f flor flores, f pared paredes, m tren trenes, m móvil móviles, m rotulador rotuladores, m señor señores, m director directores, m monitor monitores, m tractor tractores, m hospital hospitales, m comedor comedores, m español españoles, m motor motores, m pastel pasteles");
const Z_NOMEN = n("m lápiz lápices, m pez peces, f luz luces, f vez veces, f cruz cruces, f voz voces, f actriz actrices, f nariz narices, m disfraz disfraces");
const ON_NOMEN = n("m balón balones, f canción canciones, f lección lecciones, f estación estaciones, f habitación habitaciones, m avión aviones, m camión camiones, m ratón ratones, m corazón corazones, m melón melones, m limón limones, m sillón sillones, m cajón cajones, m botón botones, m león leones, m jabón jabones, m pantalón pantalones, m autobús autobuses, f televisión televisiones, f excursión excursiones");

const ohneAkzent = (s: string) => s.normalize("NFD").replace(/[\u0301]/g, "").normalize("NFC");
const endetVokal = (s: string) => /[aeiouáéíóú]$/.test(s);

/** typische Fehler bei der Mehrzahl eines Wortes; `vor` = Artikel samt Leerzeichen */
function pluralFehler(x: Nomen, vor: string): FalschWort[] {
  const out: FalschWort[] = [{ eingabe: vor + x.sg, fehlercode: "plural-fehlt", hinweis: "Das ist noch die Einzahl. Hänge die Endung für die Mehrzahl an." }];
  if (endetVokal(x.sg)) {
    out.push({ eingabe: `${vor}${x.sg}es`, fehlercode: "plural-es-nach-vokal", hinweis: "Das Wort endet auf einen Vokal. Dann ist die Endung kürzer." });
  } else {
    out.push({ eingabe: `${vor}${x.sg}s`, fehlercode: "plural-nur-s", hinweis: `„${x.sg}“ endet auf einen Konsonanten. Ein s allein reicht dann nicht.` });
  }
  if (x.sg.endsWith("z")) {
    out.push({ eingabe: `${vor}${x.sg}es`, fehlercode: "plural-z", hinweis: "Vor der Endung ändert sich beim z die Schreibweise. Welcher Buchstabe steht vor e?" });
    out.push({ eingabe: `${vor}${x.sg.slice(0, -1)}ses`, fehlercode: "plural-z", hinweis: "Aus dem z wird vor e ein anderer Buchstabe, aber kein s." });
  }
  if (x.pl !== `${x.sg}es` && ohneAkzent(x.sg) !== x.sg && x.sg !== x.pl) {
    out.push({ eingabe: `${vor}${x.sg}es`, fehlercode: "plural-akzent", hinweis: "Die Endung stimmt. Prüfe aber, ob der Akzent in der Mehrzahl noch gebraucht wird." });
  }
  return out;
}

const RAHMEN_PL: readonly ((x: Nomen) => string)[] = [
  (x) => `Aquí hay ${x.g === "m" ? "un" : "una"} ${x.sg}. Allí hay dos ___.`,
  (x) => `En el dibujo hay ${x.g === "m" ? "un" : "una"} ${x.sg}. En la foto hay tres ___.`,
  (x) => `En la foto de Nora hay ${x.g === "m" ? "un" : "una"} ${x.sg}. En la foto de Iker hay cuatro ___.`,
];

const pluralBilden = eintrag(
  "es6-plural-bilden", "W", ORT, "Aus eins mach viele", "Du schreibst die Mehrzahl eines Nomens.",
  ["Wörter auf Vokal", "Wörter auf Konsonant", "z und Akzente, mit Artikel"],
  (rng, stufe, kopf) => {
    const x = rng.pick(stufe === 1 ? REGEL : stufe === 2 ? KONSONANT : rng.next() < 0.5 ? Z_NOMEN : ON_NOMEN);
    const erklaerung = x.sg.endsWith("z")
      ? `„${x.sg}“ endet auf z. In der Mehrzahl wird z zu c und es kommt -es dazu: „${x.pl}“.`
      : endetVokal(x.sg)
        ? `„${x.sg}“ endet auf einen Vokal, deshalb kommt nur -s dazu: „${x.pl}“.`
        : `„${x.sg}“ endet auf einen Konsonanten, deshalb kommt -es dazu: „${x.pl}“.${ohneAkzent(x.sg) !== x.sg && !x.pl.startsWith(x.sg) ? " Der Akzent auf der letzten Silbe fällt dabei weg." : ""}`;
    const tipps = drei(
      `Du brauchst die Mehrzahl von „${x.sg}“.`,
      "Schau auf den letzten Buchstaben: Vokal oder Konsonant?",
      x.sg.endsWith("z") ? "Bei einem z am Ende ändert sich vor der Endung ein Buchstabe." : endetVokal(x.sg) ? "Nach einem Vokal ist die Endung nur ein Buchstabe." : "Nach einem Konsonanten hat die Endung zwei Buchstaben. Prüfe auch den Akzent.",
    );
    if (stufe < 3) {
      const satz = rng.pick(RAHMEN_PL)(x);
      return wort(kopf("Schreibe das Wort in der Mehrzahl.", tipps, erklaerung), "es", [x.pl], { reiz: { art: "text", text: satz, sprache: "es" }, falsch: falschListe([x.pl], pluralFehler(x, "")) });
    }
    const art = artikel(x.g, true, true);
    const sgArt = artikel(x.g, false, true);
    const loesung = `${art} ${x.pl}`;
    const andere = artikel(x.g === "m" ? "f" : "m", true, true);
    const falsch = falschListe([loesung], [
      { eingabe: x.pl, fehlercode: "artikel-fehlt", hinweis: "Das Nomen allein reicht nicht. Schreibe auch den Artikel in der Mehrzahl davor." },
      { eingabe: `${sgArt} ${x.pl}`, fehlercode: "numerus-artikel", hinweis: "Der Artikel steht noch in der Einzahl. Er muss auch in die Mehrzahl." },
      { eingabe: `${andere} ${x.pl}`, fehlercode: "genus-verwechselt", hinweis: "Prüfe das Geschlecht: Der Artikel in der Aufgabe zeigt es dir." },
      ...pluralFehler(x, `${art} `),
    ]);
    return wort(kopf("Schreibe alles in der Mehrzahl, mit Artikel.", tipps, `${erklaerung} Aus „${sgArt}“ wird „${art}“.`), "es", [loesung], {
      reiz: { art: "text", text: `${sgArt} ${x.sg} → ___`, sprache: "es" }, falsch,
    });
  },
);

// ------------------------------------------------------------ Kette

const ohneId = <T extends Kopf>(s: T) => {
  const { id: _i, seed: _s, station: _st, kompetenz: _k, ...rest } = s;
  return rest;
};

function kette(rng: Zufall, x: Nomen, kopf: Kopf, ausnahme: boolean): AufgabeC {
  const art = artikel(x.g, false, true);
  const artPl = artikel(x.g, true, true);
  const ablenker = BEST.filter((a) => a !== art).map((a) => artikelHinweis(a, art, x.sg, ausnahme));
  const s1 = auswahl(rng, {
    ...kopf, titel: "Artikel wählen", auftrag: `Welcher Artikel gehört zu „${x.sg}“?`,
    tipps: drei(`Überlege bei „${x.sg}“: eines oder mehrere, männlich oder weiblich?`, "Die Endung hilft oft, aber nicht immer.", ausnahme ? "Dieses Wort kann zu den Ausnahmen gehören." : ohneRegel(x.sg) ? keineRegel(x.sg) : "Denk an die Regeln zu -o, -a, -or, -ión und -dad."),
    erklaerung: `„${x.sg}“ ist ${x.g === "m" ? "männlich" : "weiblich"}${ausnahme ? ", eine Ausnahme zur Endung" : ""}: „${art} ${x.sg}“.`,
  }, art, ablenker);
  const loesung = `${artPl} ${x.pl}`;
  const s2 = wort({
    ...kopf, titel: "Mehrzahl bilden", auftrag: "Schreibe jetzt die Mehrzahl mit Artikel.",
    tipps: drei(`Setze „${art} ${x.sg}“ in die Mehrzahl.`, "Ändere beides: den Artikel und das Nomen.", "Prüfe den letzten Buchstaben des Nomens und auch den Akzent."),
    erklaerung: `Aus „${art} ${x.sg}“ wird „${loesung}“.`,
  }, "es", [loesung], {
    falsch: falschListe([loesung], [
      { eingabe: x.pl, fehlercode: "artikel-fehlt", hinweis: "Schreibe auch den Artikel in der Mehrzahl davor." },
      { eingabe: `${art} ${x.pl}`, fehlercode: "numerus-artikel", hinweis: "Der Artikel steht noch in der Einzahl. Er muss auch in die Mehrzahl." },
      { eingabe: `${artikel(x.g === "m" ? "f" : "m", true, true)} ${x.pl}`, fehlercode: "genus-verwechselt", hinweis: "Das Geschlecht bleibt in der Mehrzahl gleich. Vergleiche mit deinem ersten Schritt." },
      ...pluralFehler(x, `${artPl} `),
    ]),
  });
  return { ...kopf, format: "C", inhalt: x.sg, reiz: { art: "text", text: x.sg, sprache: "es" }, schritte: [ohneId(s1), ohneId(s2)] };
}

const artikelPluralKette = eintrag(
  "es6-artikel-plural-kette", "C", ORT, "Artikel und dann Mehrzahl", "Du bestimmst den Artikel und bildest dann die Mehrzahl.",
  ["Wörter auf -o und -a", "Wörter auf -or, -ión und -dad", "Ausnahmen und Wörter auf -z"],
  (rng, stufe, kopf) => {
    // ohne „clima“ (kaum Mehrzahl) und „radio“ („el radio“ gibt es auch)
    const schwer = [...AUSNAHME_NOMEN.filter((a) => a.sg !== "clima" && a.sg !== "radio"), ...Z_NOMEN, ...ON_NOMEN.slice(0, 8)];
    const x = rng.pick(stufe === 1 ? REGEL : stufe === 2 ? ENDUNG : schwer);
    return kette(rng, x, kopf(
      "Erst der Artikel, dann die Mehrzahl.",
      drei(`Sieh dir „${x.sg}“ an.`, "Geh Schritt für Schritt vor.", "Geschlecht zuerst, dann die Zahl."),
      `„${artikel(x.g, false, true)} ${x.sg}“ heißt in der Mehrzahl „${artikel(x.g, true, true)} ${x.pl}“.`,
    ), istAusnahme(x) || x.sg === "avión" || x.sg === "camión");
  },
);

export const EINTRAEGE_1: readonly Katalogeintrag[] = [artikelWaehlen, artikelKoerbe, pluralBilden, artikelPluralKette];
