// Unterkapitel es6-1-4: Wortschatz Schule und Familie
import { auswahl, drei, koerbe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falschListe } from "./es6-1-gemeinsam";

const ORT = "es6-1-4";

export const TAGS_4: Readonly<Record<string, string>> = {
  "wort-verwechselt": "Wörter verwechselt",
  "wortfeld-verwechselt": "Wort falsch eingeordnet",
  "verwandtschaft-verwechselt": "Verwandte verwechselt",
  "maennlich-weiblich-wort": "Männliche und weibliche Form vertauscht",
};

type Gruppe = "ding" | "ort" | "fach" | "person" | "familie";
/** es: mit Artikel; auch: weitere richtige Wörter (mit Artikel) */
interface Wort { es: string; de: string; gruppe: Gruppe; auch?: readonly string[] }
const w = (gruppe: Gruppe, liste: string): Wort[] => liste.split("; ").map((e) => {
  const [es, de, auch] = e.split("=");
  return { es, de, gruppe, ...(auch ? { auch: auch.split("/") } : {}) };
});

const DINGE = w("ding", "el libro=das Buch; el cuaderno=das Heft; el lápiz=der Bleistift; el bolígrafo=der Kugelschreiber=el boli; la goma=der Radiergummi=el borrador/la goma de borrar; la regla=das Lineal; la mochila=der Rucksack; el estuche=das Mäppchen; las tijeras=die Schere=la tijera; el pegamento=der Klebstoff; la calculadora=der Taschenrechner; la pizarra=die Tafel; la tiza=die Kreide; la mesa=der Tisch=el pupitre; la silla=der Stuhl; la ventana=das Fenster; la puerta=die Tür; el papel=das Papier; el ordenador=der Computer=la computadora/el computador; el sacapuntas=der Anspitzer; el diccionario=das Wörterbuch; el horario=der Stundenplan");
const SCHULORTE = w("ort", "el patio=der Schulhof; la biblioteca=die Bibliothek; el gimnasio=die Turnhalle; la cafetería=die Cafeteria; el aula=der Klassenraum=la clase; el pasillo=der Flur; la secretaría=das Sekretariat; el comedor=der Speisesaal");
const FAECHER = w("fach", "las matemáticas=Mathematik; la historia=Geschichte; la música=Musik; el inglés=Englisch; la biología=Biologie; el deporte=Sport; el arte=Kunst; la geografía=Erdkunde; el alemán=Deutsch");
const PERSONEN_SCHULE = w("person", "el profesor=der Lehrer=el maestro; la profesora=die Lehrerin=la maestra; el alumno=der Schüler=el estudiante; la alumna=die Schülerin=la estudiante; el compañero=der Mitschüler; la compañera=die Mitschülerin");
const FAMILIE = w("familie", "el padre=der Vater=el papá; la madre=die Mutter=la mamá; el hermano=der Bruder; la hermana=die Schwester; el abuelo=der Großvater; la abuela=die Großmutter; el tío=der Onkel; la tía=die Tante; el primo=der Cousin; la prima=die Cousine; el hijo=der Sohn; la hija=die Tochter; los padres=die Eltern=los papás; los abuelos=die Großeltern; los hermanos=die Geschwister; el nieto=der Enkel; la nieta=die Enkelin; el sobrino=der Neffe; la sobrina=die Nichte; el bisabuelo=der Urgroßvater; la bisabuela=die Urgroßmutter; el padrastro=der Stiefvater; la madrastra=die Stiefmutter; el hermanastro=der Stiefbruder; la hermanastra=die Stiefschwester; el marido=der Ehemann=el esposo; el bebé=das Baby=la bebé; los primos=die Cousins und Cousinen; los tíos=Onkel und Tante");
const SCHULE = [...DINGE, ...SCHULORTE, ...PERSONEN_SCHULE];
const ALLE = [...SCHULE, ...FAECHER, ...FAMILIE];
const deVon = (es: string) => ALLE.find((x) => x.es === es)?.de;
const nackt = (es: string) => es.replace(/^(el|la|los|las) /, "");

// ------------------------------------------------------------ Rätsel

/** satz mit ___; antwort ohne Artikel; auch: beim Schreiben ebenfalls richtig; wahl: Ablenker, von denen keiner passt */
interface Raetsel { satz: string; antwort: string; auch: readonly string[]; wahl: readonly string[]; familie: boolean; idee: string }
const FAM_M = ["abuelo", "tío", "primo", "hermano", "sobrino", "bisabuelo", "nieto", "padre", "hijo"];
const FAM_F = ["abuela", "tía", "prima", "hermana", "sobrina", "bisabuela", "nieta", "madre", "hija"];
const FAM_PL = ["padres", "abuelos", "hermanos", "tíos", "primos"];
const fam = (satz: string, antwort: string, idee: string, auch: readonly string[] = []): Raetsel => ({
  satz, antwort, auch, idee, familie: true,
  wahl: (FAM_PL.includes(antwort) ? FAM_PL : [...FAM_M, ...FAM_F]).filter((x) => x !== antwort),
});
const DING_F = ["goma", "regla", "mochila", "calculadora", "silla", "ventana", "puerta", "pizarra"];
const DING_M = ["estuche", "cuaderno", "pegamento", "bolígrafo", "libro", "diccionario", "papel"];
const ORT_F = ["biblioteca", "cafetería", "secretaría", "pizarra", "mochila"];
const ORT_M = ["patio", "gimnasio", "comedor", "pasillo", "estuche", "armario", "pupitre"];
const sch = (satz: string, antwort: string, pool: readonly string[], idee: string, ohne: readonly string[] = [], auch: readonly string[] = []): Raetsel => ({
  satz, antwort, auch, idee, familie: false, wahl: pool.filter((x) => x !== antwort && !ohne.includes(x)),
});

const RAETSEL: readonly Raetsel[] = [
  fam("La madre de mi padre es mi ___.", "abuela", "Zwei Generationen zurück, eine Frau.", ["abuelita"]),
  fam("El padre de mi madre es mi ___.", "abuelo", "Zwei Generationen zurück, ein Mann.", ["abuelito"]),
  fam("La hermana de mi madre es mi ___.", "tía", "Die Schwester eines Elternteils."),
  fam("El hermano de mi padre es mi ___.", "tío", "Der Bruder eines Elternteils."),
  fam("El hijo de mi tía es mi ___.", "primo", "Das Kind deiner Tante, ein Junge."),
  fam("La hija de mi tío es mi ___.", "prima", "Das Kind deines Onkels, ein Mädchen."),
  fam("Hugo es hijo de mis padres. Hugo es mi ___.", "hermano", "Ihr habt dieselben Eltern."),
  fam("Sara es hija de mis padres. Sara es mi ___.", "hermana", "Ihr habt dieselben Eltern."),
  fam("Mi padre y mi madre son mis ___.", "padres", "Beide zusammen.", ["papás"]),
  fam("Mi abuelo y mi abuela son mis ___.", "abuelos", "Die Eltern deiner Eltern, beide zusammen."),
  fam("La madre de mi abuela es mi ___.", "bisabuela", "Drei Generationen zurück, eine Frau."),
  fam("El padre de mi abuelo es mi ___.", "bisabuelo", "Drei Generationen zurück, ein Mann."),
  fam("El hijo de mi hermana es mi ___.", "sobrino", "Das Kind deiner Schwester, ein Junge."),
  fam("La hija de mi hermano es mi ___.", "sobrina", "Das Kind deines Bruders, ein Mädchen."),
  fam("Para mi abuelo, mi prima es su ___.", "nieta", "Was ist sie von ihrem Opa aus gesehen?"),
  fam("Para mi abuela, mi primo es su ___.", "nieto", "Was ist er von seiner Oma aus gesehen?"),
  fam("Los hermanos de mi madre y sus mujeres son mis ___.", "tíos", "Onkel und Tanten zusammen."),
  fam("Los hijos de mis tíos son mis ___.", "primos", "Die Kinder von Onkel und Tante."),
  sch("Para borrar uso la ___.", "goma", DING_F, "Damit verschwindet ein Bleistiftstrich.", [], ["goma de borrar"]),
  sch("Para hacer una línea recta uso la ___.", "regla", DING_F, "Damit wird ein Strich gerade."),
  sch("Llevo mis libros al colegio en la ___.", "mochila", DING_F, "Du trägst sie auf dem Rücken.", [], ["cartera"]),
  sch("La profesora escribe con tiza en la ___.", "pizarra", DING_F, "Alle in der Klasse schauen darauf."),
  sch("Para calcular números grandes uso la ___.", "calculadora", DING_F, "Sie rechnet für dich.", [], ["computadora"]),
  sch("En clase me siento en una ___.", "silla", DING_F, "Ein Möbelstück zum Sitzen."),
  sch("Desde el segundo piso miro la calle por la ___.", "ventana", DING_F, "Sie ist aus Glas.", ["puerta"]),
  sch("Los lápices y la goma caben en un ___ pequeño.", "estuche", DING_M, "Eine kleine Hülle für Stifte."),
  sch("Es como un libro, pero las hojas están en blanco. Allí escribo mis deberes: es mi ___.", "cuaderno", DING_M, "Es hat Linien oder Kästchen.", ["papel", "libro"], ["libreta", "bloc"]),
  sch("Para pegar una foto uso el ___.", "pegamento", DING_M, "Damit hält Papier zusammen.", [], ["celo"]),
  sch("El libro con las palabras en orden alfabético es el ___.", "diccionario", DING_M, "Darin stehen Wörter mit ihrer Bedeutung.", ["libro", "cuaderno", "papel"]),
  sch("En el recreo jugamos al aire libre en el ___.", "patio", ORT_M, "Ein Platz draußen an der Schule.", ["gimnasio"]),
  sch("Cuando llueve, hacemos deporte en el ___.", "gimnasio", ORT_M, "Eine große Halle.", ["patio", "pasillo", "comedor"], ["pabellón", "polideportivo"]),
  sch("A mediodía comemos sopa en el ___.", "comedor", ORT_M, "Der Raum zum Essen.", ["patio"]),
  sch("Para leer en silencio entre muchos libros voy a la ___.", "biblioteca", ORT_F, "Dort stehen viele Bücher."),
];

const wortWaehlen = eintrag(
  "es6-wort-waehlen", "S", ORT, "Welches Wort passt?", "Du wählst das passende spanische Wort.",
  ["Wörter rund um die Schule", "Wörter rund um die Familie", "Rätselsätze auf Spanisch"],
  (rng, stufe, kopf) => {
    if (stufe < 3) {
      const pool = stufe === 1 ? SCHULE : FAMILIE;
      const x = rng.pick(pool);
      // Ablenker zuerst mit gleichem Artikel, dann gleicher Zahl, damit „el“ oder „los“ nicht schon die Lösung zeigt
      const artikelVon = (es: string) => es.split(" ")[0];
      const mehrzahl = (es: string) => /^(los|las) /.test(es);
      const rang = (y: Wort) => (artikelVon(y.es) === artikelVon(x.es) ? 0 : mehrzahl(y.es) === mehrzahl(x.es) ? 1 : 2);
      const falsch = rng.mischen(pool.filter((y) => y.gruppe === x.gruppe && y.es !== x.es && !x.auch?.includes(y.es))).sort((p, q) => rang(p) - rang(q)).slice(0, 3);
      return auswahl(rng, kopf(
        "Wie heißt das auf Spanisch?",
        drei(`Du suchst das spanische Wort für „${x.de}“.`, "Lies jede Antwort und sag dir leise die deutsche Bedeutung.", "Streiche zuerst die Wörter, deren Bedeutung du sicher kennst."),
        `„${x.es}“ bedeutet „${x.de}“.`,
      ), x.es, falsch.map((y) => ({ text: y.es, fehlercode: "wort-verwechselt", hinweis: `„${y.es}“ bedeutet „${y.de}“. Gesucht ist etwas anderes.` })), { reiz: { art: "text", text: x.de, sprache: "de" } });
    }
    const r = rng.pick(RAETSEL);
    return auswahl(rng, kopf(
      "Welches Wort passt in die Lücke?",
      drei("Lies den ganzen Satz und überlege, was er beschreibt.", r.familie ? "Zeichne dir im Kopf einen kleinen Stammbaum." : "Stell dir die Szene in der Schule vor.", r.idee),
      `„${r.satz.replace("___", r.antwort)}“ Gesucht war „${r.antwort}“.`,
    ), r.antwort, rng.auswahl(r.wahl, 3).map((t) => ({ text: t, fehlercode: r.familie ? "verwandtschaft-verwechselt" : "wort-verwechselt", hinweis: `„${t}“ passt nicht zu dem, was der Satz beschreibt. Lies ihn Wort für Wort.` })), { reiz: { art: "text", text: r.satz, sprache: "es" } });
  },
);

/** Umschreibungen: [spanische Umschreibung, Wort] */
const UMSCHREIBUNG: readonly (readonly [string, string])[] = [
  ["la madre de mi madre", "la abuela"], ["el padre de mi padre", "el abuelo"], ["la hermana de mi padre", "la tía"], ["el hermano de mi madre", "el tío"],
  ["el hijo de mi tío", "el primo"], ["la hija de mi tía", "la prima"], ["el hijo de mi hermano", "el sobrino"], ["la hija de mi hermana", "la sobrina"],
  ["la madre de mi abuelo", "la bisabuela"], ["el padre de mi abuela", "el bisabuelo"], ["mi padre y mi madre", "los padres"], ["mi abuelo y mi abuela", "los abuelos"],
  ["una persona que enseña en el colegio (hombre)", "el profesor"], ["una sala llena de libros", "la biblioteca"], ["una sala grande para hacer deporte", "el gimnasio"], ["un lugar para jugar en el recreo", "el patio"],
  ["una cosa para borrar", "la goma"], ["una cosa para cortar", "las tijeras"], ["una bolsa para llevar los libros", "la mochila"], ["una máquina para calcular", "la calculadora"],
];

const wortZuordnen = eintrag(
  "es6-wort-zuordnen", "Z", ORT, "Wörter zuordnen", "Du verbindest Wörter mit ihrer Bedeutung.",
  ["Schule: Spanisch und Deutsch", "Familie: Spanisch und Deutsch", "Umschreibungen auf Spanisch"],
  (rng, stufe, kopf) => {
    let paare: { links: string; rechts: string }[];
    let auftrag: string;
    if (stufe === 3) {
      // Wörter derselben Auswahl müssen sich unterscheiden
      paare = rng.auswahl(UMSCHREIBUNG, 4).map(([u, x]) => ({ links: u, rechts: x }));
      auftrag = "Welches Wort passt zu welcher Umschreibung?";
    } else {
      paare = rng.auswahl(stufe === 1 ? SCHULE : FAMILIE, 4).map((x) => ({ links: x.es, rechts: x.de }));
      auftrag = "Was bedeutet welches Wort?";
    }
    // Verwandte nur dann, wenn beide beteiligten Wörter aus der Familie sind (Deutsch oder Spanisch)
    const familie = (t: string) => FAMILIE.some((f) => f.es === t || f.de === t);
    const falsch = paare.flatMap((l) => paare.flatMap((r) => (l === r ? [] : [{
      links: l.links, rechts: r.rechts, fehlercode: familie(l.rechts) && familie(r.rechts) ? "verwandtschaft-verwechselt" : "wort-verwechselt",
      hinweis: stufe === 3 ? `„${r.rechts}“ passt nicht zu „${l.links}“. Lies die Umschreibung noch einmal Wort für Wort.` : `„${r.rechts}“ ist nicht die Bedeutung von „${l.links}“.`,
    }])));
    return zuordnen(rng, kopf(
      auftrag,
      drei(
        "Beginne mit den Wörtern, die du sicher kennst.",
        // Den Genus-Tipp nur bei der Familie: Bei Schulwörtern weicht das deutsche Genus oft ab (la mesa, der Tisch)
        stufe === 3 ? "Übersetze jede Umschreibung Stück für Stück."
          : stufe === 2 ? "Achte auf den Artikel und auf die Endung: Sie zeigen dir oft männlich oder weiblich."
            : "Sprich jedes spanische Wort leise aus und denk an deinen Unterricht. Der deutsche Artikel muss nicht zum spanischen passen.",
        `Überlege zum Schluss bei „${paare[0].links}“, welche Karten noch übrig sind.`,
      ),
      `${paare.map((p) => `${p.links}: ${p.rechts}`).join("; ")}.`,
    ), paare, { sprache: "es", falsch });
  },
);

const KORB: Readonly<Record<string, string>> = { familie: "Familie", ding: "Dinge im Klassenraum", ort: "Orte in der Schule", fach: "Schulfächer" };

const wortKoerbe = eintrag(
  "es6-wort-koerbe", "Z", ORT, "Wörter sortieren", "Du sortierst Wörter nach Themen.",
  ["zwei Themen", "drei Themen", "vier Themen"],
  (rng, stufe, kopf) => {
    const pools: Readonly<Record<string, readonly Wort[]>> = { familie: FAMILIE, ding: DINGE.filter((x) => x.es !== "el horario"), ort: SCHULORTE, fach: FAECHER };
    const gruppen = stufe === 1 ? ["familie", "ding"] : stufe === 2 ? ["familie", "ding", "ort"] : ["familie", "ding", "ort", "fach"];
    const je = stufe === 1 ? 3 : stufe === 2 ? 3 : 2;
    const woerter = gruppen.flatMap((g) => rng.auswahl(pools[g], je));
    const karten = woerter.map((x) => ({ text: x.es, korb: KORB[x.gruppe] }));
    const falsch = karten.flatMap((k) => gruppen.map((g) => KORB[g]).filter((n) => n !== k.korb).map((n) => ({
      text: k.text, korb: n, fehlercode: "wortfeld-verwechselt", hinweis: `Überlege, was „${k.text}“ auf Deutsch heißt. In den Korb „${n}“ passt es nicht.`,
    })));
    return koerbe(rng, kopf(
      "Lege jedes Wort in den passenden Korb.",
      drei("Übersetze jedes Wort zuerst in Gedanken.", "Fang mit den Wörtern an, die du sicher kennst.", `Manche Wörter ähneln dem Deutschen oder Englischen. Prüfe das auch bei „${karten[0].text}“.`),
      `${woerter.map((x) => `${x.es}: ${x.de}`).join("; ")}.`,
    ), gruppen.map((g) => KORB[g]), karten, { sprache: "es", falsch });
  },
);

/** männliche und weibliche Gegenstücke */
const PAAR: Readonly<Record<string, string>> = Object.fromEntries([
  ["el padre", "la madre"], ["el hermano", "la hermana"], ["el abuelo", "la abuela"], ["el tío", "la tía"], ["el primo", "la prima"], ["el hijo", "la hija"],
  ["el nieto", "la nieta"], ["el sobrino", "la sobrina"], ["el bisabuelo", "la bisabuela"], ["el padrastro", "la madrastra"], ["el hermanastro", "la hermanastra"],
  ["el profesor", "la profesora"], ["el alumno", "la alumna"], ["el compañero", "la compañera"],
].flatMap(([m, f]) => [[m, f], [f, m]]));

const andererArtikel: Readonly<Record<string, string>> = { el: "la", la: "el", los: "las", las: "los" };

const wortSchreiben = eintrag(
  "es6-wort-schreiben", "W", ORT, "Wörter schreiben", "Du schreibst spanische Wörter selbst.",
  ["Schulwörter, der Artikel steht da", "Familienwörter mit Artikel", "Lücke in einem spanischen Satz"],
  (rng, stufe, kopf) => {
    if (stufe === 3) {
      const r = rng.pick(RAETSEL);
      const loesungen = [r.antwort, ...r.auch];
      const falsch = falschListe(loesungen, r.wahl.map((t) => ({
        eingabe: t, fehlercode: r.familie ? "verwandtschaft-verwechselt" : "wort-verwechselt", hinweis: `„${t}“ passt nicht zu dem, was der Satz beschreibt. Lies ihn Wort für Wort.`,
      })));
      return wort(kopf(
        "Schreibe das fehlende Wort auf Spanisch.",
        drei("Lies den ganzen Satz und überlege, was er beschreibt.", r.familie ? "Zeichne dir im Kopf einen kleinen Stammbaum." : "Stell dir die Szene in der Schule vor.", r.idee),
        `„${r.satz.replace("___", r.antwort)}“ Gesucht war „${r.antwort}“.`,
      ), "es", loesungen, { reiz: { art: "text", text: r.satz, sprache: "es" }, falsch });
    }
    const x = rng.pick(stufe === 1 ? SCHULE : FAMILIE);
    const art = x.es.split(" ")[0];
    const nomen = nackt(x.es);
    const gegenstueck = PAAR[x.es];
    // männliche oder weibliche Gegenform, samt weiteren Wörtern dafür (la mamá, la maestra)
    const gegen = gegenstueck ? [gegenstueck, ...(ALLE.find((y) => y.es === gegenstueck)?.auch ?? [])] : [];
    const gegenFehler = gegen.flatMap((g) => [g, nackt(g)]).map((e) => ({ eingabe: e, fehlercode: "maennlich-weiblich-wort", hinweis: "Das ist die Form für das andere Geschlecht. Lies das deutsche Wort noch einmal." }));
    const verwandt = rng.auswahl((stufe === 1 ? SCHULE : FAMILIE).filter((y) => y.gruppe === x.gruppe && y.es !== x.es && y.es !== gegenstueck && !x.auch?.includes(y.es)), 6);
    const code = stufe === 1 ? "wort-verwechselt" : "verwandtschaft-verwechselt";
    const tipps = drei(
      `Du suchst das spanische Wort für „${x.de}“.`,
      "Erinnere dich, in welchem Zusammenhang du das Wort gelernt hast.",
      `Das Nomen beginnt mit „${nomen[0]}“ und hat ${[...nomen].length} Buchstaben.`,
    );
    const erklaerung = `„${x.de}“ heißt auf Spanisch „${x.es}“.`;
    if (stufe === 1) {
      const loesungen = [nomen, x.es, ...(x.auch ?? []).flatMap((a) => [nackt(a), a])];
      const falsch = falschListe(loesungen, [...gegenFehler, ...verwandt.flatMap((y) => [nackt(y.es), y.es].map((e) => ({ eingabe: e, fehlercode: code, hinweis: `„${e}“ bedeutet „${deVon(y.es)}“. Gesucht ist etwas anderes.` })))]);
      // Gibt es weitere Wörter mit anderem Artikel (el aula, la clase), steht der Artikel nicht vor dem Feld
      return wort(kopf("Schreibe das Wort auf Spanisch.", tipps, erklaerung), "es", loesungen, {
        reiz: { art: "text", text: x.de, sprache: "de" }, ...(x.auch?.some((a) => a.split(" ")[0] !== art) ? {} : { vor: art }), falsch,
      });
    }
    const loesungen = [x.es, ...(x.auch ?? [])];
    const falsch = falschListe(loesungen, [
      ...loesungen.map((l) => ({ eingabe: nackt(l), fehlercode: "artikel-fehlt", hinweis: "Schreibe auch den Artikel davor." })),
      ...loesungen.map((l) => ({ eingabe: `${andererArtikel[l.split(" ")[0]]} ${nackt(l)}`, fehlercode: "genus-verwechselt", hinweis: "Das Nomen stimmt, aber der Artikel passt nicht zum Geschlecht." })),
      ...gegenFehler,
      ...verwandt.map((y) => ({ eingabe: y.es, fehlercode: code, hinweis: `„${y.es}“ bedeutet „${y.de}“. Gesucht ist jemand anderes.` })),
    ]);
    return wort(kopf("Schreibe das Wort auf Spanisch, mit Artikel.", tipps, erklaerung), "es", loesungen, { reiz: { art: "text", text: x.de, sprache: "de" }, falsch });
  },
);

export const EINTRAEGE_4: readonly Katalogeintrag[] = [wortWaehlen, wortZuordnen, wortKoerbe, wortSchreiben];
