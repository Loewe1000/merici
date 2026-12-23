// en6-1-2 Unregelmäßige Verben im simple past
import { auswahl, drei, wort, zuordnen, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falscheWoerter, fehler, fett, gross, type Fehler } from "./en6-1-hilfen";
import { irregverb, type Irregverb } from "./en6-1-verben";

const ORT = "en6-1-2";

// ---------------------------------------------------------------- Zuordnen
const HAEUFIG = ["go", "see", "have", "take", "eat", "buy", "make", "come", "get", "meet", "write", "find", "give", "swim"];
const MITTEL = ["run", "drink", "sing", "sleep", "leave", "tell", "say", "think", "bring", "catch", "ride", "drive", "fly", "draw", "win", "lose", "sit", "stand", "wear", "know", "throw", "feel", "build", "send", "hear", "break", "forget", "speak", "fall", "feed", "keep"];

const paare = eintrag({
  id: "en6-irreg-paare", format: "Z", ort: ORT, titel: "Grundform und Vergangenheit",
  beschreibung: "Ordne jeder Grundform ihre Vergangenheitsform zu.",
  stufen: { 1: "häufige Verben", 2: "weitere Verben", 3: "vom Deutschen zur Form" },
  baue: (rng, stufe, kopf) => {
    const pool = (stufe === 1 ? HAEUFIG : stufe === 2 ? MITTEL : [...HAEUFIG, ...MITTEL]).map(irregverb);
    const verben = rng.auswahl(pool, stufe === 1 ? 4 : 5);
    const links = (v: Irregverb) => (stufe === 3 ? v.de : v.base);
    const z = zuordnen(
      rng,
      kopf({
        auftrag: stufe === 3 ? "Welche Vergangenheitsform passt zum deutschen Verb?" : "Welche Vergangenheitsform gehört zu welcher Grundform?",
        tipps: drei(
          "Beginne mit den Paaren, die du sicher kennst.",
          "Sprich die Grundform leise und probiere einen Satz mit „Yesterday I …“.",
          "Viele unregelmäßige Verben ändern nur den Vokal in der Mitte. Die ersten Buchstaben bleiben oft gleich.",
        ),
        erklaerung: `Unregelmäßige Verben haben eigene Formen: ${verben.map((v) => `${v.base} → ${v.past}`).join(", ")}.`,
      }),
      verben.map((v) => ({ links: links(v), rechts: v.past })),
      { koepfe: [stufe === 3 ? "Deutsch" : "Grundform", "Simple past"] },
    );
    return {
      ...z,
      hinweise: Object.fromEntries(z.links.map((k) => [k.id, stufe === 3
        ? `Wie heißt „${k.text}“ auf Englisch in der Grundform? Bilde von dort aus die Vergangenheit.`
        : `Sage zu „${k.text}“ einen Satz mit „Yesterday I …“. Passt die gewählte Form dazu?`])),
    };
  },
});

// ---------------------------------------------------------------- was / were
interface WasSatz { satz: string; richtig: "was" | "were" | "wasn’t" | "weren’t" | "Was" | "Were" }
const wasSaetze = (text: string): WasSatz[] => text.trim().split("\n").map((z) => {
  const [satz, richtig] = z.split("|");
  return { satz, richtig: richtig as WasSatz["richtig"] };
});

const WAS_AUSSAGE = wasSaetze(`
I ___ at home yesterday.|was
You ___ very quiet at lunch yesterday.|were
My sister ___ ill last week.|was
We ___ at the lake last Saturday.|were
The weather ___ lovely last weekend.|was
The shops ___ closed last Sunday.|were
Omar ___ late for football practice yesterday.|was
Lina and Mia ___ in the same team last year.|were
It ___ very cold last night.|was
My grandparents ___ in the garden an hour ago.|were
The film last night ___ too long.|was
There ___ a spider in my shoe yesterday.|was
There ___ three ducks on the pond yesterday.|were
The tickets ___ cheap last summer.|were
Our hotel last summer ___ near the beach.|was
I ___ tired after the trip yesterday.|was
They ___ at the zoo last Friday.|were
The pizza ___ delicious last night.|was
The children ___ hungry after swimming yesterday.|were
My bag ___ under the bed yesterday.|was
His shoes ___ wet after the walk last Sunday.|were
She ___ nine years old last year.|was
You and Ben ___ first in the race last Friday.|were
The museum ___ full yesterday.|was
The people at the campsite ___ friendly last summer.|were
He ___ at the dentist this time yesterday.|was
There ___ no milk in the fridge yesterday.|was
There ___ lots of stars in the sky last night.|were
The test ___ easy last Tuesday.|was
We ___ on the train an hour ago.|were
`);
const WAS_NEIN = wasSaetze(`
I ___ hungry last night, so I didn’t eat anything.|wasn’t
We ___ at school yesterday. It was Sunday.|weren’t
The water ___ warm yesterday, so we didn’t swim.|wasn’t
Jan ___ at the party last Friday. He was ill.|wasn’t
The shops ___ open last Sunday.|weren’t
My parents ___ happy about the broken window yesterday.|weren’t
The test last week ___ difficult. Everybody passed it.|wasn’t
You ___ at home yesterday, so I left a note.|weren’t
It ___ sunny yesterday. It rained all day.|wasn’t
The twins ___ in bed last night. They were in the kitchen.|weren’t
She ___ tired last night, so she stayed up late.|wasn’t
The tickets ___ expensive last year. They cost one euro.|weren’t
Our dog ___ in the garden an hour ago. It was on the sofa.|wasn’t
There ___ any apples left yesterday.|weren’t
There ___ a lift in the old house we visited last week.|wasn’t
My shoes ___ clean after the hike yesterday.|weren’t
The film last night ___ funny. Nobody laughed.|wasn’t
We ___ ready when the bus came yesterday.|weren’t
I ___ afraid of the big dog at all yesterday.|wasn’t
The boys ___ at the pool last Friday. They were at the cinema.|weren’t
The soup ___ hot enough at lunch yesterday.|wasn’t
His answers last week ___ wrong. He got full marks.|weren’t
Grandma ___ at home yesterday, so we waited outside.|wasn’t
The streets ___ busy early last Sunday.|weren’t
The computer ___ on a minute ago. The screen was black.|wasn’t
They ___ late yesterday. They were ten minutes early.|weren’t
The box ___ heavy, so I carried it alone yesterday.|wasn’t
The flowers ___ red last spring. They were yellow.|weren’t
Ali ___ interested in chess last year. Now he loves it.|wasn’t
`);
const WAS_FRAGE = wasSaetze(`
___ you at the pool yesterday?|Were
___ your brother with you last night?|Was
___ they happy with the present yesterday?|Were
___ it cold in the mountains last week?|Was
___ the museum open last Monday?|Was
___ the tickets in your pocket a minute ago?|Were
___ I too loud last night?|Was
___ your friends at the concert last Friday?|Were
___ Grandpa a teacher thirty years ago?|Was
___ we the last guests yesterday?|Were
___ the pancakes good yesterday?|Were
___ there a playground near the hotel you had last summer?|Was
___ there many people on the beach yesterday?|Were
___ she nervous before the race last Saturday?|Was
___ the children quiet in the library yesterday?|Were
___ the weather nice on your trip last week?|Was
___ the windows open last night?|Were
___ he at football practice yesterday?|Was
___ your new shoes expensive when you bought them?|Were
___ Mrs Lee at school last week?|Was
___ the game exciting yesterday evening?|Was
___ you and Sam in the same tent last summer?|Were
___ the boat trip long yesterday?|Was
___ the shells on the beach pretty last year?|Were
___ the dog with you in the park an hour ago?|Was
___ your cousins in Spain last month?|Were
___ there a queue at the zoo yesterday?|Was
___ there any clouds in the sky yesterday?|Were
`);

const wasWere = eintrag({
  id: "en6-irreg-was-were", format: "S", ort: ORT, titel: "was oder were?",
  beschreibung: "Wähle die passende Vergangenheitsform von be.",
  stufen: { 1: "Aussagesätze", 2: "verneinte Sätze", 3: "Fragen" },
  baue: (rng, stufe, kopf) => {
    const s = rng.pick(stufe === 1 ? WAS_AUSSAGE : stufe === 2 ? WAS_NEIN : WAS_FRAGE);
    const klein = s.richtig.toLowerCase() as "was" | "were" | "wasn’t" | "weren’t";
    const gegen = { was: "were", were: "was", "wasn’t": "weren’t", "weren’t": "wasn’t" }[klein];
    const form = (t: string) => (stufe === 3 ? gross(t) : t);
    const zahl = fehler("einzahl-mehrzahl-bei-be", "Schau auf das Subjekt: Ist es eine Person oder Sache, oder sind es mehrere? Bei you gilt immer die Form für mehrere.");
    const praes = fehler("be-in-gegenwart", "Diese Form steht in der Gegenwart. Der Satz spricht über die Vergangenheit.");
    const did = fehler("did-mit-be", "Das Verb be braucht kein did. Es hat eigene Vergangenheitsformen.");
    const grundform = fehler("grundform-statt-past", "Das ist die Grundform von be. Der Satz braucht eine Vergangenheitsform.");
    const pool: [string, Fehler][] = stufe === 2
      ? [[klein.startsWith("wasn") ? "isn’t" : "aren’t", praes], ["didn’t be", did], ["don’t be", praes], ["not be", grundform]]
      : stufe === 3
        ? [[klein === "was" ? "is" : "are", praes], ["did be", did], ["does be", praes], ["be", grundform]]
        : [[klein === "was" ? "is" : "are", praes], ["did be", did], ["be", grundform], ["been", fehler("partizip-statt-past", "Diese Form kommt nie allein nach dem Subjekt vor.")]];
    // Teils zwei ähnlich gebaute Ablenker mit did, damit die Lösung nicht an der Ähnlichkeit zu erraten ist
    const paar: [string, Fehler][] = stufe === 2 ? [["didn’t be", did], [`didn’t ${klein.slice(0, -3)}`, did]] : [["did be", did], [`did ${klein}`, did]];
    const weitere = stufe > 1 && rng.next() < 0.5 ? paar : rng.auswahl(pool, 2);
    const ablenker: OptionEntwurf[] = [{ text: form(gegen), ...zahl }, ...weitere.map(([t, f]) => ({ text: form(t), ...f }))];
    return auswahl(rng, kopf({
      auftrag: stufe === 3 ? "Die Frage geht in die Vergangenheit. Was gehört in die Lücke?" : "Der Satz spielt in der Vergangenheit. Was gehört in die Lücke?",
      tipps: drei(
        "Gesucht ist eine Vergangenheitsform von be.",
        "Finde zuerst das Subjekt und zähle: eins oder mehrere?",
        "Die eine Form gehört zu I, he, she, it und zur Einzahl, die andere zu you, we, they und zur Mehrzahl. Bei „there“ zählt das Wort dahinter.",
      ),
      erklaerung: `Hier steht „${s.richtig}“. Bei I, he, she, it und Einzahl heißt es was, bei you, we, they und Mehrzahl were.`,
    }), s.richtig, ablenker, { reiz: { art: "text", text: s.satz, sprache: "en" } });
  },
});

// ---------------------------------------------------------------- Sätze mit Lücke
interface Satz { verb: Irregverb; satz: string }
const saetze = (text: string): Satz[] => text.trim().split("\n").map((z) => {
  const [base, satz] = z.split("|");
  return { verb: irregverb(base), satz };
});

const LEICHT = saetze(`
go|We ___ to the seaside last summer.
go|Ella ___ to bed early last night.
see|I ___ a fox in our street yesterday.
see|We ___ a great show last Friday.
have|Tom ___ a cold last week.
have|We ___ lots of fun at the park yesterday.
take|Grandpa ___ a photo of us a minute ago.
take|I ___ the wrong bus yesterday.
eat|The dog ___ my sandwich an hour ago.
eat|We ___ ice cream after dinner last night.
buy|Mum ___ new boots on Saturday last week.
buy|I ___ two postcards yesterday.
make|Dad ___ a salad for lunch yesterday.
make|The children ___ a tent out of blankets last weekend.
come|Aunt Rita ___ to visit us last Sunday.
come|The postman ___ late yesterday.
get|I ___ a letter from my friend two days ago.
get|Sami ___ a kite for his birthday last year.
meet|We ___ some nice people at the campsite last August.
meet|Lea ___ her new teacher yesterday.
write|Kim ___ a long message last night.
write|I ___ a story about a robot last week.
find|Noah ___ a shell on the beach yesterday.
find|We ___ an old coin in the garden last spring.
give|My friend ___ me a sticker after school yesterday.
give|The guide ___ us a map an hour ago.
swim|We ___ in the lake last Monday.
swim|Aylin ___ ten lengths yesterday.
`);
const WEITER = saetze(`
run|The boys ___ to the bus stop yesterday afternoon.
drink|I ___ two glasses of juice a minute ago.
sing|Our class ___ a song at the party last Friday.
sleep|We ___ in a barn last summer.
leave|The train ___ five minutes ago.
tell|Grandma ___ us a funny story last night.
say|Ben ___ goodbye and went home yesterday.
think|I ___ about you last weekend.
bring|Zoe ___ a cake to school yesterday.
catch|The goalkeeper ___ the ball a second ago.
ride|We ___ horses on the farm last August.
drive|Uncle Ali ___ us to the airport last Monday.
fly|The kite ___ high above the trees yesterday.
draw|Mia ___ a dragon on her folder last week.
win|Our team ___ the match last Saturday.
lose|I ___ my left glove yesterday.
sit|The cat ___ on my homework last night.
stand|We ___ in the queue for an hour yesterday.
wear|Jonas ___ a pirate costume last carnival.
know|Sara ___ the answer yesterday.
throw|Pia ___ the stick into the river a moment ago.
feel|I ___ sick on the ferry last summer.
build|We ___ a huge sandcastle last July.
send|Dad ___ a postcard to Grandma last week.
hear|I ___ a strange noise last night.
break|Leo ___ a cup an hour ago.
forget|Mum ___ the sun cream yesterday.
speak|A nice woman ___ to us at the station last Friday.
fall|Finn ___ off his skateboard yesterday.
feed|The children ___ the goats at the farm last Sunday.
keep|Last year he ___ all his match tickets in a box.
`);
const ALLE = [...LEICHT, ...WEITER];

/** falsche Eingaben, wenn die Vergangenheit gesucht ist */
function pastFehler(v: Irregverb): [string, Fehler][] {
  return [
    [v.reg, fehler("regelmaessig-gebildet", "Dieses Verb ist unregelmäßig. Es bekommt keine Endung ed.")],
    [`${v.base}ed`, fehler("regelmaessig-gebildet", "Dieses Verb ist unregelmäßig. Es bekommt keine Endung ed.")],
    [v.base, fehler("grundform-statt-past", "Das ist die Grundform. Der Satz spricht über die Vergangenheit.")],
    [v.s, fehler("s-form-statt-past", "Die Form mit s steht für die Gegenwart. Achte auf die Zeitangabe.")],
    [v.pp, fehler("partizip-statt-past", "Diese Form braucht have oder has davor. Hier steht das Verb allein.")],
    [`${v.past}ed`, fehler("doppelte-vergangenheit", "Die Vergangenheit steckt schon im Wort. Es kommt keine Endung mehr dazu.")],
    [`did ${v.base}`, fehler("did-im-aussagesatz", "In einem normalen Aussagesatz steht kein did. Nimm die Vergangenheitsform des Verbs.")],
  ];
}

// Gegenwart als Gewohnheit, dann „auch damals“
const AUCH: readonly { verb: Irregverb; vorher: string; satz: string }[] = `
take|Ben usually takes the bus to school.|Yesterday he ___ the bus, too.
go|Mia goes swimming on Mondays.|Last Monday she ___ swimming, too.
see|We see our cousins every summer.|Last summer we ___ them, too.
have|Dad always has a coffee at nine.|Yesterday he ___ one at nine, too.
eat|Tom eats an apple every day.|Yesterday he ___ one, too.
buy|Gran buys bread on Saturdays.|Last Saturday she ___ some, too.
make|Lou makes pancakes on Sundays.|Last Sunday she ___ them, too.
come|The ice cream van comes on Fridays.|Last Friday it ___, too.
get|Ali gets up at seven.|This morning he ___ up at seven, too.
meet|Nina meets her friends after school.|Yesterday she ___ them, too.
write|Sam writes in his diary at night.|Last night he ___ in it, too.
find|Our dog always finds the ball.|Yesterday it ___ the ball, too.
give|Grandpa gives us sweets after lunch.|Yesterday he ___ us some, too.
swim|Ada swims in the sea every morning.|Yesterday morning she ___ there, too.
run|Jo runs in the park on Sundays.|Last Sunday he ___ there, too.
drink|Kim drinks milk at breakfast.|This morning she ___ milk, too.
sing|Dad sings in the shower.|This morning he ___ there, too.
sleep|The baby sleeps after lunch.|Yesterday it ___ after lunch, too.
leave|The first bus leaves at six.|Yesterday it ___ at six, too.
tell|Aunt Bea tells jokes at dinner.|Last night she ___ some, too.
think|I often think of our holiday.|Last week I ___ of it, too.
bring|Eli brings his football on Tuesdays.|Last Tuesday he ___ it, too.
catch|Lea catches the early train.|Yesterday she ___ it, too.
ride|Ole rides his bike to practice.|Yesterday he ___ it there, too.
drive|Mum drives to work.|Last Monday she ___ there, too.
draw|Yara draws animals in the holidays.|Last holiday she ___ some, too.
win|Our team often wins at home.|Last week they ___ at home, too.
wear|Max wears a cap in summer.|Last summer he ___ one, too.
feed|Ida feeds the rabbits before school.|Yesterday she ___ them, too.
build|We build a snowman every winter.|Last winter we ___ one, too.
send|Gran sends a card every year.|Last year she ___ one, too.
`.trim().split("\n").map((z) => {
  const [base, vorher, satz] = z.split("|");
  const v = irregverb(base);
  return { verb: v, vorher: fett(vorher, v.s, v.base), satz };
});

const schreiben = eintrag({
  id: "en6-irreg-schreiben", format: "W", ort: ORT, titel: "Unregelmäßige Formen schreiben",
  beschreibung: "Schreibe die Vergangenheitsform eines unregelmäßigen Verbs.",
  stufen: { 1: "häufige Verben", 2: "weitere Verben", 3: "aus der Gegenwart ableiten" },
  baue: (rng, stufe, kopf) => {
    const a = stufe === 3 ? rng.pick(AUCH) : null;
    const s = a ? null : rng.pick(stufe === 1 ? LEICHT : WEITER);
    const v = a ? a.verb : s!.verb;
    const text = a ? `${a.vorher}\n${a.satz}` : s!.satz;
    return wort(kopf({
      auftrag: a ? "So ist es immer, und so war es auch beim letzten Mal. Schreibe das fett gedruckte Verb in der Vergangenheit." : `Das ist schon vorbei. Schreibe „${v.base}“ im simple past in die Lücke.`,
      tipps: drei(
        a ? "Suche im ersten Satz das Verb und überlege seine Grundform." : "Die Zeitangabe zeigt: Vergangenheit.",
        "Dieses Verb ist unregelmäßig. Erinnere dich an seine eigene Form.",
        "Probiere leise „Yesterday I …“ mit diesem Verb. Oft ändert sich der Vokal in der Mitte oder das Ende.",
      ),
      erklaerung: `${v.base} ist unregelmäßig: ${v.base} → ${v.past}.`,
    }), "en", [v.past], { reiz: { art: "text", text, sprache: "en" }, falsch: falscheWoerter([v.past], pastFehler(v)) });
  },
});

// ---------------------------------------------------------------- Fehler verbessern
/** Sätze mit Nicht-Form nach didn’t oder did: [Verb, Satz mit ## an der Fehlerstelle] */
const NACH_DID: readonly { verb: Irregverb; satz: string }[] = `
go|We didn’t ## to the zoo yesterday.
see|I didn’t ## the rainbow this morning.
have|Did you ## a good time at the fair?
take|Mum didn’t ## the umbrella last Monday.
eat|Did the rabbit ## the carrot last night?
buy|We didn’t ## any souvenirs last summer.
make|Did Jan ## the sandwiches yesterday?
come|My friend didn’t ## to the party last Friday.
get|Did you ## my message an hour ago?
meet|Where did you ## Lina yesterday?
write|I didn’t ## a postcard last week.
find|Did Grandpa ## his glasses this morning?
give|The man didn’t ## us a ticket.
swim|Did you ## in the sea last August?
run|The dog didn’t ## after the ball yesterday.
drink|Did Tim ## all the lemonade last night?
sleep|I didn’t ## well in the tent.
bring|Did you ## your swimming things yesterday?
ride|We didn’t ## our bikes last weekend.
fly|Did they ## to Italy last year?
win|Our team didn’t ## on Saturday.
lose|Did you ## your key yesterday?
wear|Ali didn’t ## a helmet last time.
speak|Did she ## to the coach after the match?
fall|The little boy didn’t ## into the water.
tell|Didn’t he ## you the news last night?
`.trim().split("\n").map((z) => {
  const [base, satz] = z.split("|");
  return { verb: irregverb(base), satz };
});

const zeige = (satz: string, falsch: string) => satz.replace(/___|##/, `**${falsch}**`);

const korrigieren = eintrag({
  id: "en6-irreg-korrigieren", format: "W", ort: ORT, titel: "Finde den richtigen Ausdruck",
  beschreibung: "Verbessere eine fehlerhafte Verbform in einem Satz.",
  stufen: { 1: "falsche ed-Formen", 2: "Grundform, s-Form und dritte Form", 3: "auch Sätze mit did" },
  baue: (rng, stufe, kopf) => {
    const nachDid = stufe === 3 && rng.next() < 0.5;
    let v: Irregverb;
    let falschForm: string;
    let satz: string;
    if (nachDid) {
      const z = rng.pick(NACH_DID);
      v = z.verb;
      falschForm = rng.pick([v.past, v.reg].filter((f) => f !== v.base));
      satz = zeige(z.satz, falschForm);
    } else {
      const z = rng.pick(ALLE);
      v = z.verb;
      const kandidaten = stufe === 1 ? [v.reg] : [v.base, v.s, ...(v.pp !== v.past && v.pp !== v.base ? [v.pp] : [])];
      falschForm = rng.pick(stufe === 3 ? [v.reg, ...kandidaten] : kandidaten);
      satz = zeige(z.satz, falschForm);
    }
    const loesung = nachDid ? v.base : v.past;
    const falsch: [string, Fehler][] = nachDid
      ? [
        [falschForm, fehler("fehler-abgeschrieben", "Du hast das markierte Wort unverändert übernommen. Schau auf das Wort did oder didn’t im Satz.")],
        [v.past, fehler("past-nach-did", "Die Vergangenheit steckt schon in did. Danach braucht das Verb keine eigene Vergangenheit.")],
        [v.reg, fehler("regelmaessig-gebildet", "Dieses Verb ist unregelmäßig, und nach did steht ohnehin keine Form mit ed.")],
        [v.s, fehler("s-form-nach-did", "Nach did steht nie eine Form mit s.")],
        [v.pp, fehler("partizip-nach-did", "Diese Form braucht have oder has davor. Hier steht did.")],
      ]
      : [[falschForm, fehler("fehler-abgeschrieben", "Du hast das markierte Wort unverändert übernommen. Verbessere es.")], ...pastFehler(v)];
    return wort(kopf({
      auftrag: "Das fett gedruckte Wort ist nicht richtig. Schreibe es verbessert.",
      tipps: drei(
        "Lies den ganzen Satz. Achte auf die Zeit und auf kleine Wörter vor dem Verb.",
        "Überlege, wie die Grundform des markierten Wortes heißt.",
        "Steht did oder didn’t im Satz, gilt eine andere Form als in einem normalen Aussagesatz.",
      ),
      erklaerung: nachDid ? `Nach did und didn’t steht die Grundform: „${v.base}“.` : `${v.base} ist unregelmäßig. Im Aussagesatz heißt die Vergangenheit „${v.past}“.`,
    }), "en", [loesung], { reiz: { art: "text", text: satz, sprache: "en" }, falsch: falscheWoerter([loesung], falsch) });
  },
});

export const EINTRAEGE_2: readonly Katalogeintrag[] = [paare, wasWere, korrigieren, schreiben];

export const TAGS_2: Readonly<Record<string, string>> = {
  "einzahl-mehrzahl-bei-be": "was und were verwechselt",
  "be-in-gegenwart": "be in der Gegenwart",
  "did-mit-be": "did mit be",
  "partizip-statt-past": "Dritte Form statt simple past",
  "regelmaessig-gebildet": "Unregelmäßiges Verb mit ed",
  "doppelte-vergangenheit": "Vergangenheit doppelt markiert",
  "fehler-abgeschrieben": "Fehler nicht verbessert",
  "past-nach-did": "Vergangenheit nach did",
  "s-form-nach-did": "s-Form nach did",
  "partizip-nach-did": "Dritte Form nach did",
};
