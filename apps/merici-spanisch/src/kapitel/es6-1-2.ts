// Unterkapitel es6-1-2: Das Verb ser
import { auswahl, drei, reihe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import { DEUTSCH, PERSONEN, PRONOMEN, SER, WIE, amSatzanfang, eintrag, falschSer, fehlerPerson, hinweisForm, ohnePunkt, type Person, type Stufe } from "./es6-1-gemeinsam";

const ORT = "es6-1-2";

/** Sätze mit Nomen oder Name als Subjekt: [Subjekt, Rest] je Person */
const SUBJEKT: readonly (readonly (readonly [string, string])[])[] = [
  [["Yo", "de Perú."], ["Yo", "de Bolivia."], ["Yo", "muy alto."], ["Yo", "alumna de sexto."], ["Yo", "el hermano de Nora."], ["Yo", "de Sevilla."]],
  [["Tú", "de Chile."], ["Tú", "muy simpático."], ["Tú", "mi mejor amiga."], ["Tú", "de Valencia."], ["Tú", "el primo de Samir."], ["Tú", "muy rápida."]],
  [["Mi madre", "de Cuba."], ["Mi padre", "profesor."], ["La profesora", "de Madrid."], ["Lucía", "muy divertida."], ["Mi perro", "pequeño."], ["El abuelo de Karim", "de México."]],
  [["Mi hermana y yo", "de Ecuador."], ["Lucas y yo", "amigos."], ["Mi primo y yo", "muy altos."], ["Mi amiga y yo", "de la misma clase."], ["Mi padre y yo", "de Colombia."], ["Amira y yo", "vecinas."]],
  [["Tú y tu hermano", "de Argentina."], ["Tú y Pablo", "muy amables."], ["Tú y tu prima", "de Bilbao."], ["Tú y Elif", "buenas amigas."], ["Tú y tus padres", "muy simpáticos."], ["Tú y Mateo", "del mismo equipo."]],
  [["Mis padres", "de Uruguay."], ["Los chicos", "de Málaga."], ["Ana y Leo", "hermanos."], ["Las profesoras", "muy simpáticas."], ["Mis primos", "de Paraguay."], ["Los perros de Sara", "muy grandes."]],
];

/** Minidialoge ohne Subjekt; die gesuchte Form steht nie schon in Zeile A: [Zeile A, Zeile B, Person] */
const DIALOG: readonly (readonly [string, string, Person])[] = ([
  [0, [["¿De dónde eres?", "___ de Honduras."], ["¿Eres nuevo aquí?", "Sí, ___ nuevo."], ["¿Quién eres?", "___ el primo de Julia."], ["¿Eres de Toledo?", "No, no ___ de Toledo."], ["Hola, ¿cómo te llamas?", "___ Nadia."], ["¿Eres la hermana de Hugo?", "Sí, ___ su hermana."]]],
  [1, [["Mi familia es de Panamá.", "¿Y tú? ¿También ___ de allí?"], ["Yo soy Daniel.", "Hola, Daniel. Entonces ___ el chico nuevo."], ["¿Yo? Tengo doce años.", "¿En serio? ___ muy alto."], ["Mira mi dibujo.", "¡___ un gran artista!"], ["Perdona, no soy Marta.", "Entonces, ¿quién ___?"], ["Siempre te ayudo, Elif.", "Gracias, Leo. ___ muy amable."]]],
  [2, [["¿Y Carla? ¿De dónde viene?", "___ de Guatemala."], ["Mira, un señor con gafas.", "___ mi abuelo."], ["¿Y tu perro?", "___ pequeño y marrón."], ["¿Tu madre trabaja en el hospital?", "Sí, ___ doctora."], ["¿Te gusta Omar?", "Sí, ___ muy simpático."], ["Mira esta caja.", "___ un regalo para ti."]]],
  [3, [["¿Sois hermanos?", "Sí, ___ hermanos."], ["¿De dónde sois?", "___ de Venezuela."], ["¿Vosotras sois de sexto?", "Sí, ___ de sexto."], ["¿Sois de aquí?", "No, no ___ de aquí."], ["¿Quiénes sois?", "___ los vecinos nuevos."], ["¿Sois amigos de Yara?", "Sí, ___ sus amigos."]]],
  [4, [["Somos de Costa Rica.", "¿___ de Costa Rica? ¡Qué bien!"], ["Hola, somos Carla y Eva.", "Hola. ¿___ las nuevas alumnas?"], ["Mi amiga y yo tenemos la misma mochila.", "¿___ hermanas?"], ["Mi hermano y yo jugamos al fútbol.", "¡___ muy buenos!"], ["Venimos de lejos.", "¿De dónde ___?"], ["Eva y yo siempre estamos juntas.", "Claro, ___ muy buenas amigas."]]],
  [5, [["¿Y tus abuelos?", "___ de Nicaragua."], ["Mira, esos niños.", "___ mis primos."], ["¿Te gustan las clases?", "Sí, ___ muy interesantes."], ["Mira mis libros.", "¡___ muy viejos!"], ["¿Tus amigas viven en este barrio?", "Sí, ___ de aquí."], ["¿Y Luis y Eva? Tocan muy bien.", "___ músicos."]]],
] as const).flatMap(([p, liste]) => liste.map(([a, b]) => [a, b, p as Person] as const));

interface SerSatz { person: Person; text: string; subjekt: string | null }

function satz(rng: Zufall, stufe: Stufe): SerSatz {
  const p = rng.pick(PERSONEN);
  if (stufe === 3) {
    const [a, b] = rng.pick(DIALOG.filter((d) => d[2] === p));
    return { person: p, text: `A: ${a}\nB: ${b}`, subjekt: null };
  }
  const [s, rest] = rng.pick(SUBJEKT[p]);
  const subjekt = stufe === 1 ? rng.pick(PRONOMEN[p]) : s;
  // Bei Stufe 1 steht das Pronomen; der Rest muss zum gewählten Geschlecht passen
  const passend = stufe === 1 ? rng.pick(PRONOMEN_REST[subjekt]) : rest;
  return { person: p, text: `${subjekt} ___ ${passend}`, subjekt };
}

const LAND = ["de Perú.", "de Chile.", "de Cuba.", "de Bolivia.", "de Ecuador."];
const PRONOMEN_REST: Readonly<Record<string, readonly string[]>> = {
  Yo: [...LAND, "de aquí.", "de sexto."],
  Tú: [...LAND, "muy amable.", "de Madrid."],
  "Él": [...LAND, "alto.", "simpático."],
  Ella: [...LAND, "alta.", "simpática."],
  Nosotros: [...LAND, "amigos.", "altos."],
  Nosotras: [...LAND, "amigas.", "altas."],
  Vosotros: [...LAND, "hermanos.", "muy rápidos."],
  Vosotras: [...LAND, "hermanas.", "muy rápidas."],
  Ellos: [...LAND, "primos.", "muy divertidos."],
  Ellas: [...LAND, "primas.", "muy divertidas."],
};

/** Nennt die Zeile mit der Lücke das Pronomen selbst („¿Y tú?“)? */
const nenntTu = (text: string) => /B: .*tú(?![a-záéíóúñ])/.test(text);

const tippsSer = (s: SerSatz) =>
  drei(
    s.subjekt ? `Wer ist im Satz gemeint? Schau auf „${s.subjekt}“.` : "Lies beide Zeilen: Wer spricht mit wem, und über wen?",
    "Sag dir die Formen von ser der Reihe nach auf, von ich bis sie.",
    s.subjekt ? `„${s.subjekt}“ entspricht ${WIE[s.person]}.` : `In der Lücke geht es um: ${DEUTSCH[s.person]}.`,
  );
const erklaerungSer = (s: SerSatz) =>
  `Zu ${WIE[s.person]} gehört bei ser die Form „${SER[s.person]}“.${s.subjekt || nenntTu(s.text) ? "" : " Das Pronomen fällt weg, weil die Form schon zeigt, wer gemeint ist."}`;

const serWaehlen = eintrag(
  "es6-ser-waehlen", "S", ORT, "Welche Form von ser?", "Du wählst die passende Form von ser.",
  ["mit Pronomen", "mit Namen und Nomen", "im Minidialog ohne Subjekt"],
  (rng, stufe, kopf) => {
    const s = satz(rng, stufe);
    const gross = amSatzanfang(s.text);
    const zeige = (f: string) => (gross ? f[0].toUpperCase() + f.slice(1) : f);
    const ablenker = rng.auswahl(PERSONEN.filter((p) => p !== s.person), 3).map((p) => ({
      text: zeige(SER[p]), fehlercode: fehlerPerson(s.person, p), hinweis: hinweisForm(SER[p], p, s.person),
    }));
    return auswahl(rng, kopf("Welche Form von ser passt in die Lücke?", tippsSer(s), erklaerungSer(s)), zeige(SER[s.person]), ablenker, { reiz: { art: "text", text: s.text, sprache: "es" } });
  },
);

const serSchreiben = eintrag(
  "es6-ser-schreiben", "W", ORT, "ser selbst schreiben", "Du schreibst die passende Form von ser.",
  ["mit Pronomen", "mit Namen und Nomen", "im Minidialog ohne Subjekt"],
  (rng, stufe, kopf) => {
    const s = satz(rng, stufe);
    return wort(kopf("Schreibe die passende Form von ser.", tippsSer(s), erklaerungSer(s)), "es", [SER[s.person]], {
      reiz: { art: "text", text: s.text, sprache: "es" }, falsch: falschSer(s.person),
    });
  },
);

/** Orte: [spanisch, deutsch] */
const ORTE: readonly (readonly [string, string])[] = [
  ["de Cuba", "aus Kuba"], ["de Perú", "aus Peru"], ["de Chile", "aus Chile"], ["de Bolivia", "aus Bolivien"], ["de España", "aus Spanien"],
  ["de México", "aus Mexiko"], ["de Alemania", "aus Deutschland"], ["de Francia", "aus Frankreich"], ["de Italia", "aus Italien"], ["de Colombia", "aus Kolumbien"],
  ["de Ecuador", "aus Ecuador"], ["de Uruguay", "aus Uruguay"], ["de Polonia", "aus Polen"], ["de Turquía", "aus der Türkei"], ["de aquí", "von hier"],
];
const DE_SER = ["Ich bin", "Du bist", "Er oder sie ist", "Wir sind", "Ihr seid", "Sie sind"];

const serZuordnen = eintrag(
  "es6-ser-zuordnen", "Z", ORT, "ser zuordnen", "Du ordnest Subjekte, Formen und Sätze zu.",
  ["Pronomen und Form", "Satzanfang und Satzende", "Sätze ohne Pronomen, mit Verneinung und zwei Orten"],
  (rng, stufe, kopf) => {
    let paare: { links: string; rechts: string }[];
    let personen: Person[];
    /** nur Stufe 3: Ort und Verneinung je Paar */
    let inhalt: { ort: string; nein: boolean }[] = [];
    let auftrag: string;
    if (stufe === 1) {
      personen = rng.auswahl(PERSONEN, 4);
      auftrag = "Welche Form von ser gehört zu welchem Pronomen?";
      paare = personen.map((p) => ({ links: rng.pick(PRONOMEN[p]), rechts: SER[p] }));
    } else if (stufe === 2) {
      personen = rng.auswahl(PERSONEN, 4);
      auftrag = "Welches Satzende gehört zu welchem Anfang?";
      paare = personen.map((p) => { const [s, rest] = rng.pick(SUBJEKT[p]); return { links: s, rechts: `${SER[p]} ${rest}` }; });
    } else {
      auftrag = "Welcher deutsche Satz passt zu welchem spanischen Satz?";
      const [a, b] = rng.auswahl(ORTE, 2);
      const [p, q, r] = rng.auswahl(PERSONEN, 3);
      // eine Person zweimal und zwei Orte: Form, Ort und „no“ müssen gelesen werden
      const liste: [Person, readonly [string, string], boolean][] = [[p, a, false], [p, b, true], [q, a, true], [r, b, false]];
      personen = liste.map((x) => x[0]);
      inhalt = liste.map(([, o, nein]) => ({ ort: o[0], nein }));
      paare = liste.map(([x, o, nein]) => ({
        links: nein ? `No ${SER[x]} ${o[0]}.` : `${SER[x][0].toUpperCase()}${SER[x].slice(1)} ${o[0]}.`,
        rechts: `${DE_SER[x]}${nein ? " nicht" : ""} ${o[1]}.`,
      }));
    }
    const rueck = (i: number, j: number, linkeKarte: string, rechteKarte: string) => {
      const links = ohnePunkt(linkeKarte), rechts = ohnePunkt(rechteKarte);
      if (stufe < 3) return { fehlercode: fehlerPerson(personen[i], personen[j]), hinweis: `„${links}“ und „${rechts}“ meinen nicht dieselbe Person. Geh die Formen von ser der Reihe nach durch.` };
      if (personen[i] !== personen[j]) return { fehlercode: fehlerPerson(personen[i], personen[j]), hinweis: `Die Form in „${links}“ meint eine andere Person als „${rechts}“.` };
      return inhalt[i].nein !== inhalt[j].nein
        ? { fehlercode: "verneinung-uebersehen", hinweis: `Die Person passt. Prüfe aber, ob „${links}“ verneint ist.` }
        : { fehlercode: "ort-verwechselt", hinweis: `Die Person passt. Lies in „${links}“ den Ort noch einmal.` };
    };
    const falsch = paare.flatMap((l, i) => paare.flatMap((r, j) => (i === j ? [] : [{ links: l.links, rechts: r.rechts, ...rueck(i, j, l.links, r.rechts) }])));
    return zuordnen(rng, kopf(
      auftrag,
      drei(
        stufe === 3 ? "Achte auf drei Dinge: die Form von ser, den Ort und das Wort no." : `Beginne mit „${paare[0].links}“ und überlege, welche Person das ist.`,
        "Sag dir die Formen von ser der Reihe nach auf.",
        `Bestimme zu jeder Karte die Person, zum Beispiel bei „${paare[1].links}“.`,
      ),
      `${paare.map((p) => (stufe === 3 ? `${p.links.slice(0, -1)} = ${p.rechts.slice(0, -1)}` : `${p.links} ${p.rechts.replace(/\.$/, "")}`)).join("; ")}. Jede Person hat bei ser ihre eigene Form.`,
    ), paare, { sprache: "es", falsch });
  },
);

/** Sätze als Kärtchen, durch „|“ getrennt */
const FRAGEN: readonly (readonly string[])[][] = [
  [
    "¿De|dónde|eres|tú?", "¿De|dónde|es|tu|madre?", "¿De|dónde|es|la|chica?", "¿De|dónde|son|tus|tíos?", "¿Cómo|es|tu|perro?", "¿Cómo|es|la|profesora?",
    "¿Cómo|son|tus|primos?", "¿Quién|es|ese|chico?", "¿Quiénes|son|esas|chicas?", "¿Eres|tú|el|nuevo?", "¿Sois|de|la|misma|clase?", "¿Es|ella|tu|hermana?",
    "¿Son|ellos|tus|abuelos?", "¿Quién|es|el|padre|de Yara?", "Yo|soy|de|Cuba.", "Nosotros|somos|muy|buenos|amigos.", "Ella|es|mi|tía.", "Mi|padre|es|profesor.",
    "Mis|primos|son|muy|altos.", "Tú|eres|muy|amable.", "Nosotras|somos|de|Chile.", "Ellos|son|mis|vecinos.", "Mi|abuela|es|de|Perú.", "La|clase|es|muy|divertida.",
    "Vosotros|sois|mis|amigos.", "El|perro|es|muy|pequeño.", "Yo|soy|la|hermana|de Nora.", "Mi|hermana|es|muy|simpática.", "Mis|padres|son|de|Colombia.", "Tú|eres|mi|mejor|amigo.",
  ].map((s) => s.split("|")),
  [
    "¿De|dónde|es|tu|amigo?", "¿De|dónde|son|tus|primos?", "¿De|dónde|es|la|profesora?", "¿De|dónde|son|los|chicos?", "¿De|dónde|es|tu|abuela?", "¿De|dónde|son|tus|padres?",
    "¿Cómo|es|tu|nueva|escuela?", "¿Cómo|es|el|hermano|de Lola?", "¿Cómo|son|las|clases|de música?", "¿Quién|es|la|chica|alta?", "¿Quiénes|son|los|chicos|nuevos?",
    "¿Tu|madre|es|de|Chile?", "¿Tu|hermano|es|alumno|de sexto?", "¿Tus|abuelos|son|de|Cuba?", "¿La|profesora|es|de|Madrid?", "¿Tu|perro|es|muy|grande?", "¿Los|vecinos|son|de|Italia?",
    "¿El|chico nuevo|es|tu|primo?", "¿Vosotras|sois|las|hermanas|de Iker?", "¿Tú|eres|el|amigo|de Sara?", "¿Ellos|son|de|la|clase?",
    "Mi|mejor|amiga|es|de Perú.", "El padre|de Amira|es|doctor.", "Las|clases|de arte|son|divertidas.", "Mi|hermano pequeño|es|muy rápido.", "La tía|de Hugo|es|profesora.",
  ].map((s) => s.split("|")),
  [
    "No,|no|soy|de|Chile.", "No,|Ana|no|es|de|Perú.", "No,|no|somos|de|aquí.", "No,|ellos|no|son|mis|primos.", "No,|mi padre|no|es|profesor.",
    "Nosotros|no|somos|de|la|misma|clase.", "Mis|abuelos|no|son|de|Madrid.", "Mi|perro|no|es|muy|grande.", "La|chica nueva|no|es|de|Italia.", "Tú|y|tu|hermano|no|sois|altos.",
    "¿Tu|amigo|no|es|de|Bolivia?", "¿Vosotros|no|sois|de|sexto?", "¿No|eres|la|prima|de Leo?", "¿No|sois|los|vecinos|de Marta?",
    "¿De|dónde|es|el|padre|de Yara?", "¿De|dónde|son|los|abuelos|de Samir?", "¿Cómo|es|la|hermana|de tu|amigo?", "¿Quién|es|el|chico|de la|foto?", "¿Quiénes|son|las|chicas|del|patio?",
    "Soy|de|Ecuador,|¿y|tú?", "Somos|de|sexto,|¿y|vosotros?", "Mi madre|es|doctora,|¿y|la|tuya?",
    "Yo|no|soy|de aquí,|pero|mi madre|sí.",
    "No,|no|es|mi|hermano.", "No,|nosotras|no|somos|hermanas.", "¿Es|verdad|que|sois|de|Cuba?",
  ].map((s) => s.split("|")),
];

const serFrage = eintrag(
  "es6-ser-frage", "R", ORT, "Fragen und Sätze bauen", "Du baust Fragen und Sätze mit ser.",
  ["kurze Fragen und Sätze", "längere Fragen mit ¿ und ?", "Verneinung und zweiteilige Sätze"],
  (rng, stufe, kopf) => {
    const teile = rng.pick(FRAGEN[stufe - 1]);
    const ganz = teile.join(" ");
    const frage = ganz.includes("?");
    return reihe(rng, kopf(
      frage ? "Lege die Wörter in die richtige Reihenfolge." : "Baue aus den Kärtchen einen Satz.",
      drei(
        frage ? "Suche zuerst den Anfang und das Ende: Großbuchstabe und Satzzeichen helfen dir." : "Suche das Kärtchen mit dem Großbuchstaben und das mit dem Punkt.",
        ganz.startsWith("¿De dónde") || ganz.startsWith("¿Cómo") || ganz.startsWith("¿Quién") ? "Nach dem Fragewort kommt die Form von ser." : "Überlege, wer etwas ist, und stelle das Verb dazu.",
        /(^|\s|¿)[Nn]o(\s|,)/.test(ganz) ? "Das Wort no steht direkt vor der Form von ser." : "Was zusammengehört, bleibt nebeneinander, zum Beispiel ein Begleiter und sein Nomen.",
      ),
      `Richtig ist: ${ganz} ${frage ? "Eine Frage beginnt im Spanischen mit ¿ und hat auch am Ende ein Fragezeichen." : "Zuerst steht meist, wer gemeint ist, dann die Form von ser."}`,
    ), teile, { sprache: "es" });
  },
);

export const TAGS_2: Readonly<Record<string, string>> = {
  "ort-verwechselt": "Ort im Satz verwechselt",
  "verneinung-uebersehen": "Verneinung überlesen",
};

export const EINTRAEGE_2: readonly Katalogeintrag[] = [serZuordnen, serWaehlen, serSchreiben, serFrage];
