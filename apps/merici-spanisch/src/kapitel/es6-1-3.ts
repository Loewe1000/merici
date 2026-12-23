// Unterkapitel es6-1-3: Verben auf -ar
import { auswahl, drei, reihe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import type { Zufall } from "@app/src/content/sprache/zufall";
import { DEUTSCH, PERSONEN, PRONOMEN, WIE, amSatzanfang, eintrag, falschAr, falschListe, fehlerPerson, form, hinweisForm, ohnePunkt, type Person, type Stufe } from "./es6-1-gemeinsam";

const ORT = "es6-1-3";

export const TAGS_3: Readonly<Record<string, string>> = {
  "verneinung-fehlt": "Verneinung mit no vergessen",
  "no-falsche-stelle": "no an falscher Stelle",
  "verb-verwechselt": "Anderes Verb gewählt",
};

/** Verb, Ergänzung, deutsche Formen (ich … sie), deutsche Verneinung nach dem Verb */
interface Verb { inf: string; rest: string; de: readonly string[]; deNein: string }
const v = (inf: string, rest: string, de: string, deNein: string): Verb => ({ inf, rest, de: de.split(" "), deNein });
const VERBEN: readonly Verb[] = [
  v("hablar", "español", "spreche sprichst spricht sprechen sprecht sprechen", "kein Spanisch"),
  v("estudiar", "en la biblioteca", "lerne lernst lernt lernen lernt lernen", "nicht in der Bibliothek"),
  v("trabajar", "en casa", "arbeite arbeitest arbeitet arbeiten arbeitet arbeiten", "nicht zu Hause"),
  v("escuchar", "música", "höre hörst hört hören hört hören", "keine Musik"),
  v("mirar", "las fotos", "betrachte betrachtest betrachtet betrachten betrachtet betrachten", "die Fotos nicht"),
  v("comprar", "pan", "kaufe kaufst kauft kaufen kauft kaufen", "kein Brot"),
  v("cantar", "en el coro", "singe singst singt singen singt singen", "nicht im Chor"),
  v("bailar", "en la fiesta", "tanze tanzt tanzt tanzen tanzt tanzen", "nicht auf der Feier"),
  v("dibujar", "un gato", "zeichne zeichnest zeichnet zeichnen zeichnet zeichnen", "keine Katze"),
  v("caminar", "por el parque", "laufe läufst läuft laufen lauft laufen", "nicht durch den Park"),
  v("preparar", "la cena", "mache machst macht machen macht machen", "das Abendessen nicht"),
  v("practicar", "judo", "übe übst übt üben übt üben", "kein Judo"),
  v("buscar", "el estuche", "suche suchst sucht suchen sucht suchen", "das Mäppchen nicht"),
  v("llevar", "una mochila azul", "trage trägst trägt tragen tragt tragen", "keinen blauen Rucksack"),
  v("nadar", "en el mar", "schwimme schwimmst schwimmt schwimmen schwimmt schwimmen", "nicht im Meer"),
  v("cocinar", "una sopa", "koche kochst kocht kochen kocht kochen", "keine Suppe"),
  v("pintar", "la puerta", "streiche streichst streicht streichen streicht streichen", "die Tür nicht"),
  v("desayunar", "en la cocina", "frühstücke frühstückst frühstückt frühstücken frühstückt frühstücken", "nicht in der Küche"),
];

const SUBJEKTE: readonly (readonly string[])[] = [
  ["Yo"], ["Tú"],
  ["Mi madre", "Mi primo", "La profesora", "Lucía", "El abuelo de Karim", "Mi vecina"],
  ["Mi hermana y yo", "Lucas y yo", "Mi padre y yo", "Amira y yo", "Mis amigos y yo"],
  ["Tú y tu hermano", "Tú y Elif", "Tú y tu prima", "Tú y Mateo", "Tú y tus padres"],
  ["Mis padres", "Los chicos", "Ana y Leo", "Las profesoras", "Mis primos"],
];

/** Minidialoge ohne Subjekt: [Zeile A, Zeile B mit ___, Verb, Person]; die gesuchte Form steht nie schon in Zeile A */
const DIALOG: readonly (readonly [string, string, string, Person])[] = ([
  [0, [["¿Hablas inglés?", "Sí, ___ un poco de inglés.", "hablar"], ["¿Qué escuchas?", "___ una canción nueva.", "escuchar"], ["¿Estudias hoy?", "Sí, ___ por la tarde.", "estudiar"], ["¿Qué dibujas?", "___ un caballo.", "dibujar"], ["¿Cantas en el coro?", "No, no ___ en el coro.", "cantar"], ["¿Qué compras?", "___ un cuaderno.", "comprar"]]],
  [1, [["Canto muy mal.", "No es verdad, ___ muy bien.", "cantar"], ["Busco mi goma.", "¿Por qué no ___ en la mochila?", "buscar"], ["Hablo tres idiomas.", "¿En serio ___ tres idiomas?", "hablar"], ["Cocino con mi abuelo.", "¡Qué bien! ¿Qué ___ con él?", "cocinar"], ["Nado todos los días.", "¿Dónde ___?", "nadar"], ["Practico judo.", "¿Desde cuándo ___ judo?", "practicar"]]],
  [2, [["¿Y tu tía?", "___ en un hospital.", "trabajar"], ["¿Y Pablo en el conservatorio?", "___ música.", "estudiar"], ["¿Te gusta la comida de tu padre?", "Sí, ___ muy bien.", "cocinar"], ["¿Qué hace Nora?", "___ un dibujo.", "dibujar"], ["¿Omar sabe alemán?", "No, no ___ alemán.", "hablar"], ["¿Tu abuela hace deporte?", "Sí, ___ todas las mañanas.", "caminar"]]],
  [3, [["¿Qué hacéis?", "___ la cena.", "preparar"], ["¿Habláis español?", "Sí, ___ un poco.", "hablar"], ["¿Dónde estudiáis?", "___ en casa.", "estudiar"], ["¿Bailáis en la fiesta?", "¡Claro que ___!", "bailar"], ["¿Qué miráis?", "___ un mapa.", "mirar"], ["¿Trabajáis juntas?", "Sí, ___ juntas.", "trabajar"]]],
  [4, [["Mi hermana y yo cantamos en casa.", "¿Y ___ cada día?", "cantar"], ["Mi hermana y yo buscamos a Luna.", "¿___ también en el patio?", "buscar"], ["Mi padre y yo compramos fruta.", "¿Dónde ___ la fruta?", "comprar"], ["Mis amigos y yo escuchamos la radio.", "¿Qué programa ___?", "escuchar"], ["Lucas y yo pintamos la clase.", "¿De qué color la ___?", "pintar"], ["Mi primo y yo desayunamos muy temprano.", "¿A qué hora ___?", "desayunar"]]],
  [5, [["¿Qué hacen tus primos?", "___ en el mar.", "nadar"], ["¿Y tus padres?", "___ en una tienda.", "trabajar"], ["¿Qué hacen las chicas?", "___ un cuento.", "escuchar"], ["¿Los niños hacen un dibujo?", "No, no ___, cantan.", "dibujar"], ["¿Y Eva y Samir?", "___ en la biblioteca.", "estudiar"], ["¿Qué hacen tus abuelos?", "___ fotos viejas.", "mirar"]]],
] as const).flatMap(([p, liste]) => liste.map(([a, b, inf]) => [a, b, inf, p as Person] as const));

interface ArSatz { person: Person; inf: string; text: string; subjekt: string | null }

function satz(rng: Zufall, stufe: Stufe): ArSatz {
  const p = rng.pick(PERSONEN);
  if (stufe === 3) {
    const [a, b, inf] = rng.pick(DIALOG.filter((d) => d[3] === p));
    return { person: p, inf, text: `A: ${a}\nB: ${b}`, subjekt: null };
  }
  const verb = rng.pick(VERBEN);
  const subjekt = stufe === 1 ? rng.pick(PRONOMEN[p]) : rng.pick(SUBJEKTE[p]);
  return { person: p, inf: verb.inf, text: `${subjekt} ___ ${verb.rest}.`, subjekt };
}

const tippsAr = (s: ArSatz) =>
  drei(
    s.subjekt ? `Wer tut hier etwas? Schau auf „${s.subjekt}“.` : "Lies beide Zeilen: Wer spricht, und wer tut etwas?",
    `Streiche bei ${s.inf} die Endung -ar und hänge die passende Endung an.`,
    s.subjekt ? `„${s.subjekt}“ entspricht ${WIE[s.person]}.` : `Gesucht ist die Form für: ${DEUTSCH[s.person]}.`,
  );
const erklaerungAr = (s: ArSatz) =>
  `Zu ${WIE[s.person]} gehört die Endung -${["o", "as", "a", "amos", "áis", "an"][s.person]}, also „${form(s.inf, s.person)}“.${s.subjekt ? "" : " Das Pronomen fällt meist weg, weil die Endung die Person zeigt."}`;

const arWaehlen = eintrag(
  "es6-ar-waehlen", "S", ORT, "Welche Endung passt?", "Du wählst die passende Form eines Verbs auf -ar.",
  ["mit Pronomen", "mit Namen und Nomen", "im Minidialog ohne Subjekt"],
  (rng, stufe, kopf) => {
    const s = satz(rng, stufe);
    const ablenker = rng.auswahl(PERSONEN.filter((p) => p !== s.person), 3).map((p) => ({
      text: form(s.inf, p), fehlercode: fehlerPerson(s.person, p), hinweis: hinweisForm(form(s.inf, p), p, s.person),
    }));
    const amAnfang = amSatzanfang(s.text);
    const zeige = (f: string) => (amAnfang ? f[0].toUpperCase() + f.slice(1) : f);
    return auswahl(rng, kopf(`Welche Form von ${s.inf} passt in die Lücke?`, tippsAr(s), erklaerungAr(s)), zeige(form(s.inf, s.person)),
      ablenker.map((a) => ({ ...a, text: zeige(a.text) })), { reiz: { art: "text", text: s.text, sprache: "es" } });
  },
);

const arSchreiben = eintrag(
  "es6-ar-schreiben", "W", ORT, "Verben selbst schreiben", "Du schreibst die passende Verbform.",
  ["mit Pronomen", "mit Namen und Nomen", "Verneinung aus dem Deutschen, ohne Vorgabe der Form"],
  (rng, stufe, kopf) => {
    if (stufe < 3) {
      const s = satz(rng, stufe);
      return wort(kopf(`Schreibe die passende Form von ${s.inf}.`, tippsAr(s), erklaerungAr(s)), "es", [form(s.inf, s.person)], {
        reiz: { art: "text", text: s.text, sprache: "es" }, falsch: falschAr(s.inf, s.person),
      });
    }
    const p = rng.pick(PERSONEN);
    const verb = rng.pick(VERBEN);
    const f = form(verb.inf, p);
    const deSubjekt = ["Ich", "Du", rng.pick(["Er", "Sie"]), "Wir", "Ihr", "Sie"][p];
    const sie = p === 5 ? " (Mehrzahl)" : p === 2 && deSubjekt === "Sie" ? " (eine Person)" : "";
    const basis = `no ${f}`;
    const pronomen = p === 2 ? [deSubjekt === "Er" ? "él" : "ella"] : PRONOMEN[p].map((x) => x.toLowerCase());
    const loesungen = [basis, ...pronomen.map((x) => `${x} ${basis}`)];
    const falsch = falschListe(loesungen, [
      { eingabe: f, fehlercode: "verneinung-fehlt", hinweis: "Der deutsche Satz ist verneint. Welches kleine Wort gehört vor das Verb?" },
      { eingabe: `${f} no`, fehlercode: "no-falsche-stelle", hinweis: "Im Spanischen steht no nicht hinter dem Verb." },
      ...falschAr(verb.inf, p, "no "),
    ]);
    const deutsch = `${deSubjekt}${sie} ${verb.de[p]} ${verb.deNein}.`;
    return wort(kopf(
      `Ergänze den spanischen Satz mit dem Verb ${verb.inf} und der Verneinung.`,
      drei("Der Satz ist verneint. Du brauchst zwei Wörter.", `Welche Person ist „${deSubjekt}${sie}“? Bilde dazu die Form von ${verb.inf}.`, "Das Verneinungswort steht vor dem Verb."),
      `Die Verneinung steht mit „no“ direkt vor dem Verb: „${basis}“. Die Endung zeigt die Person, ein Pronomen ist nicht nötig.`,
    ), "es", loesungen, { reiz: { art: "text", text: `„${deutsch}“\n___ ${verb.rest}.` }, falsch });
  },
);

const DE_PRON = ["Ich", "Du", "Er oder sie", "Wir", "Ihr", "Sie"];

const arZuordnen = eintrag(
  "es6-ar-zuordnen", "Z", ORT, "Verbformen zuordnen", "Du ordnest Personen und Verbformen zu.",
  ["Pronomen und Form", "Satzanfang und Satzende", "Sätze ohne Pronomen und deutsche Sätze"],
  (rng, stufe, kopf) => {
    let paare: { links: string; rechts: string }[];
    let personen: Person[];
    let verben: Verb[];
    let auftrag: string;
    if (stufe === 1) {
      const verb = rng.pick(VERBEN);
      personen = rng.auswahl(PERSONEN, 4);
      verben = personen.map(() => verb);
      paare = personen.map((p) => ({ links: rng.pick(PRONOMEN[p]), rechts: form(verb.inf, p) }));
      auftrag = `Welche Form von ${verb.inf} gehört zu welchem Pronomen?`;
    } else if (stufe === 2) {
      personen = rng.auswahl(PERSONEN, 4);
      verben = rng.auswahl(VERBEN, 4);
      paare = personen.map((p, i) => ({ links: rng.pick(SUBJEKTE[p]), rechts: `${form(verben[i].inf, p)} ${verben[i].rest}.` }));
      auftrag = "Welches Satzende gehört zu welchem Anfang?";
    } else {
      const zwei = rng.auswahl(VERBEN, 2);
      personen = rng.auswahl(PERSONEN, 3);
      // zwei Verben, mindestens eine Person mit beiden: Verb und Endung müssen gelesen werden
      const liste: [Person, Verb][] = [[personen[0], zwei[0]], [personen[0], zwei[1]], [personen[1], zwei[0]], [personen[2], zwei[1]]];
      personen = liste.map(([p]) => p);
      verben = liste.map(([, x]) => x);
      const gross = (s: string) => s[0].toUpperCase() + s.slice(1);
      paare = liste.map(([p, x]) => ({ links: `No ${form(x.inf, p)} ${x.rest}.`, rechts: `${DE_PRON[p]} ${x.de[p]} ${x.deNein}.` }));
      paare = paare.map((q) => ({ links: gross(q.links), rechts: q.rechts }));
      auftrag = "Welcher deutsche Satz passt zu welchem spanischen Satz?";
    }
    const falsch = paare.flatMap((l, i) => paare.flatMap((r, j) => {
      if (i === j) return [];
      const gleich = personen[i] === personen[j];
      return [{
        links: l.links, rechts: r.rechts,
        fehlercode: gleich ? "verb-verwechselt" : fehlerPerson(personen[i], personen[j]),
        hinweis: gleich
          ? `Die Person passt, aber in „${ohnePunkt(l.links)}“ geht es um eine andere Tätigkeit.`
          : `„${ohnePunkt(l.links)}“ und „${ohnePunkt(r.rechts)}“ meinen nicht dieselbe Person. Achte auf die Endung des Verbs.`,
      }];
    }));
    return zuordnen(rng, kopf(
      auftrag,
      drei(
        `Lies „${paare[0].links}“ und bestimme die Person.`,
        "Die Endung des Verbs zeigt, wer etwas tut.",
        stufe === 3 ? "Zwei Sätze haben dieselbe Person. Dann entscheidet die Bedeutung des Verbs." : `Gehe alle Karten durch, auch „${paare[1].links}“, und ordne die sichersten zuerst zu.`,
      ),
      `${paare.map((p) => (stufe === 3 ? `${p.links.slice(0, -1)} = ${p.rechts.slice(0, -1)}` : `${p.links} ${p.rechts.replace(/\.$/, "")}`)).join("; ")}. Die Endungen -o, -as, -a, -amos, -áis und -an zeigen die Person.`,
    ), paare, { sprache: "es", falsch });
  },
);

const SAETZE: readonly (readonly string[])[][] = [
  [
    "Ana|no|habla|inglés.", "Yo|no|trabajo|hoy.", "Leo|no|canta|bien.", "Tú|no|escuchas|la radio.", "Mi madre|no|compra|pan.", "Ellos|no|bailan|salsa.",
    "Nosotros|no|estudiamos|francés.", "Mi padre|no|cocina|pescado.", "Nora|dibuja|un|perro.", "Yo|preparo|la|cena.", "Los niños|nadan|muy|bien.",
    "Mi tía|trabaja|en|Lima.", "Pablo|busca|su|mochila.", "Ella|lleva|una|gorra.", "Vosotros|habláis|muy|rápido.", "Mis|abuelos|caminan|mucho.",
    "Tú|pintas|la|mesa.", "Sara|mira|el|mapa.", "Yo|no|miro|la tele.", "Lucas|no|nada|hoy.", "Ellas|no|dibujan|animales.", "Tú|no|buscas|las llaves.",
    "Mi hermano|no|desayuna|mucho.", "Nosotras|no|pintamos|paredes.", "Amira|practica|con|Julia.", "Karim|compra|dos|cuadernos.",
  ].map((s) => s.split("|")),
  [
    "No|escuchamos|música|en|clase.", "No|trabajo|los|domingos.", "No|hablamos|alemán|en|casa.", "No|compro|la|fruta|aquí.", "No|estudiáis|en|la|biblioteca.",
    "No|cantan|en|el|coro.", "No|nadas|en|el|río.", "No|miro|las|fotos|viejas.", "No|bailamos|en|la|cocina.", "No|buscan|el|libro|rojo.",
    "Mi|primo|no|practica|ningún|deporte.", "La|profesora|no|habla|muy|rápido.", "Mis|padres|no|trabajan|en|casa.", "Los|chicos|no|dibujan|en|la|pared.",
    "Mi|abuela|cocina|una|sopa|rica.", "El|padre|de Eva|prepara|el|desayuno.", "Tú|y|tu|hermana|pintáis|muy|bien.", "Mi|hermano pequeño|lleva|gafas.",
    "Ana y Leo|caminan|al|colegio.", "Mi|vecina|compra|flores|para Lola.", "No|desayunamos|en|el|jardín.", "No|dibujo|nunca|caballos.",
    "La|niña|no|escucha|el|cuento.", "Mi|amigo|no|estudia|con|Hugo.", "No|preparas|tu|mochila|solo.", "No|llevan|uniforme|en|su|colegio.",
  ].map((s) => s.split("|")),
  [
    "¿Por|qué|no|estudias|con|tu|amiga?", "¿Por|qué|no|cantáis|en|el|coro?", "¿Por|qué|no|trabaja|tu|tío?", "¿Por|qué|no|habla|el|chico|nuevo?",
    "¿Dónde|compran|el|pan|tus|padres?", "¿Dónde|practicas|judo|con|Samir?", "¿Qué|escucha|la|hermana|de Iker?", "¿Qué|dibujáis|en|la|clase|de arte?",
    "¿Con|quién|bailas|en|la|fiesta?", "¿Con|quién|prepara|la|cena|tu padre?",
    "¿Tus|padres|no|trabajan|en|casa?", "¿Tu|prima|no|habla|español?", "¿Vosotros|no|miráis|nunca|la|tele?", "¿Tu|abuelo|no|cocina|los|domingos?",
    "No,|no|hablo|muy|bien|inglés.", "No,|no|estudiamos|en|la|misma|clase.", "No,|mi|madre|no|trabaja|aquí.", "No,|no|busco|mi|estuche.",
    "No,|ellos|no|nadan|en|invierno.", "No,|no|compramos|nada|hoy.",
    "Yo|canto,|pero|mi|hermano|no|canta.", "Ella|dibuja,|pero|yo|no|dibujo.", "Nosotros|bailamos,|pero|ellos|no|bailan.",
    "Mi|padre|cocina|y|yo|preparo|la mesa.", "Tú|cantas|y|yo|toco|la guitarra.", "Mis|primos|hablan|mucho,|¿verdad?", "¿No|buscáis|a|vuestro|perro?",
  ].map((s) => s.split("|")),
];

const arSatz = eintrag(
  "es6-ar-satz", "R", ORT, "Sätze mit -ar Verben", "Du baust Sätze mit Verben auf -ar und mit no.",
  ["kurze Sätze", "längere Sätze mit Verneinung", "Fragen und zweiteilige Sätze"],
  (rng, stufe, kopf) => {
    const teile = rng.pick(SAETZE[stufe - 1]);
    const ganz = teile.join(" ");
    const hatNo = /(^|\s)[Nn]o(\s|,)/.test(ganz);
    return reihe(rng, kopf(
      ganz.includes("?") ? "Baue aus den Kärtchen eine Frage." : "Baue aus den Kärtchen einen Satz.",
      drei(
        "Suche zuerst den Anfang und das Ende: Großbuchstabe und Satzzeichen helfen dir.",
        "Suche dann das Verb und überlege, wer etwas tut.",
        hatNo ? "Das Wort no steht direkt vor dem Verb, das verneint wird." : "Was zusammengehört, bleibt nebeneinander, zum Beispiel ein Begleiter und sein Nomen.",
      ),
      `Richtig ist: ${ganz} ${hatNo ? "Bei der Verneinung steht no direkt vor dem Verb." : ganz.startsWith("¿") ? "In der Frage steht zuerst das Fragewort, dann das Verb. Wer etwas tut, kommt oft danach." : "Zuerst steht meist, wer etwas tut, dann das Verb und die Ergänzung."}`,
    ), teile, { sprache: "es" });
  },
);

export const EINTRAEGE_3: readonly Katalogeintrag[] = [arZuordnen, arWaehlen, arSchreiben, arSatz];
