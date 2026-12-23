// en6-1-3 Fragen und Verneinung mit did, was/were ohne did, Signalwörter und Stellung der Zeitangabe
import { auswahl, drei, koerbe, reihe, wort, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falscheWoerter, fehler, gross, type Fehler } from "./en6-1-hilfen";

const ORT = "en6-1-3";
const zeilen = (text: string): string[][] => text.trim().split("\n").map((z) => z.split("|"));

// ---------------------------------------------------------------- Signalwörter
const VORBEI = "schon vorbei";
const JETZT = "gerade jetzt";
const OFT = "immer wieder";
const SIGNALE: Readonly<Record<string, readonly string[]>> = {
  [VORBEI]: ["yesterday", "last week", "two days ago", "last summer", "an hour ago", "last night", "three weeks ago", "last Friday", "yesterday evening", "a month ago", "last year", "ten minutes ago", "last weekend", "in the summer of 2019", "the day before yesterday"],
  [JETZT]: ["now", "right now", "at the moment", "Look!", "Listen!", "at this very second"],
  [OFT]: ["every day", "every week", "usually", "often", "sometimes", "always", "never", "on Mondays", "twice a week", "at weekends"],
};
const SAETZE: Readonly<Record<string, readonly string[]>> = {
  [VORBEI]: ["We went to the zoo.", "She lost her hat.", "They played cards.", "I saw a whale.", "He didn’t call.", "Did you sleep well?", "Tom was ill.", "We made a fire.", "Mia found a key.", "The bus left.", "Grandma baked a pie.", "You were great."],
  [JETZT]: ["She is reading.", "They are swimming.", "I am cooking.", "He isn’t listening.", "Are you sleeping?", "The baby is laughing.", "We are making a fire.", "The bus is leaving."],
  [OFT]: ["He plays chess.", "We walk to school.", "She doesn’t eat fish.", "Do you like jazz?", "Mia finds lots of shells.", "The bus leaves from here.", "Grandma bakes bread.", "They play cards."],
};

const signal = eintrag({
  id: "en6-did-signale", format: "Z", ort: ORT, titel: "Wann passiert das?",
  beschreibung: "Sortiere Zeitangaben und Sätze nach der Zeit.",
  stufen: { 1: "Signalwörter", 2: "mehr Signalwörter", 3: "ganze Sätze ohne Signalwort" },
  baue: (rng, stufe, kopf) => {
    const quelle = stufe === 3 ? SAETZE : SIGNALE;
    const je = stufe === 1 ? [3, 2, 2] : [3, 2, 3];
    const namen = [VORBEI, JETZT, OFT];
    const karten = namen.flatMap((n, i) => rng.auswahl(quelle[n], je[i]).map((text) => ({ text, korb: n })));
    return koerbe(rng, kopf({
      auftrag: stufe === 3 ? "Wann passiert das? Sortiere die Sätze." : "Wann passiert das? Sortiere die Angaben in die Körbe.",
      tipps: stufe === 3
        ? drei("Achte auf die Form des Verbs, nicht auf den Inhalt.", "Gerade jetzt: am, is, are mit ing. Immer wieder: Grundform oder Verb mit s, auch mit do oder does.", "Die Vergangenheit erkennst du an ed, an eigenen Formen bei unregelmäßigen Verben oder an did, was und were.")
        : drei("Stell dir jede Angabe in einem Satz vor.", "Frag dich: Ist es schon vorbei, passiert es gerade oder wiederholt es sich?", "Wörter mit last, ago und yesterday schauen zurück. Andere sagen, wie oft etwas geschieht."),
      erklaerung: "Zur abgeschlossenen Vergangenheit passt das simple past, zu gerade jetzt das present progressive, zu Wiederholtem das simple present.",
    }), namen, karten, {
      sprache: "en",
      hinweiseKorb: {
        [VORBEI]: "Hierhin gehört nur, was abgeschlossen in der Vergangenheit liegt. Prüfe diese Karte noch einmal.",
        [JETZT]: "Hierhin gehört nur, was genau in diesem Augenblick geschieht. Prüfe diese Karte noch einmal.",
        [OFT]: "Hierhin gehört, was sich wiederholt oder allgemein gilt. Prüfe diese Karte noch einmal.",
      },
    });
  },
});

// ---------------------------------------------------------------- Richtige Frage oder Verneinung wählen
// Subjekt|Grundform|Vergangenheit|Rest (mit Zeitangabe)
const TATEN = zeilen(`
you|watch|watched|the match last night
Mia|buy|bought|a kite yesterday
your brother|clean|cleaned|his bike last Sunday
they|go|went|to the beach last week
Leon|see|saw|the lighthouse yesterday
Aylin|make|made|a fruit salad yesterday
you|take|took|photos at the castle yesterday
Sam|write|wrote|a postcard two days ago
the girls|play|played|volleyball after school yesterday
Grandpa|find|found|his glasses yesterday morning
you|eat|ate|the last biscuit an hour ago
Noor|visit|visited|her uncle last month
Tom|ride|rode|his skateboard to the park yesterday
your parents|drive|drove|to the airport last Friday
Kemal|swim|swam|in the lake last summer
Ella|draw|drew|a map of the island last week
the dog|catch|caught|the stick yesterday
you|meet|met|your new teacher last Monday
Jonas|bring|brought|a tent to the campsite last summer
Lina|lose|lost|her ticket at the station yesterday
we|have|had|fish for dinner last night
Ben|sleep|slept|in a hammock last August
you|hear|heard|the storm last night
Pia|build|built|a sandcastle yesterday
Mr Novak|give|gave|the class a quiz last week
your sister|show|showed|you a magic trick yesterday
Zoe|feed|fed|the ducks last Saturday
they|win|won|the game last weekend
Nico|paint|painted|the shed last Monday
Mrs Ali|sell|sold|her old car last month
Oskar|fix|fixed|the lamp yesterday
Hana|sing|sang|a solo at the concert last night
`).map(([s, base, past, rest]) => ({ s, base, past, rest }));

// Fragewort|Subjekt|Grundform|Vergangenheit|Rest
const WFRAGEN = zeilen(`
Where|you|go|went|last summer
What|Mia|buy|bought|at the market
When|they|arrive|arrived|yesterday
Why|Tom|leave|left|early last night
What|you|do|did|at the weekend
Where|Grandma|find|found|the old photo
Who|you|meet|met|at the pool yesterday
How|Ali|get|got|to the museum
What|your friends|see|saw|at the zoo
When|the film|start|started|last night
Why|you|call|called|me an hour ago
Where|Noah|hide|hid|the present
What|we|eat|ate|on the ferry
How long|she|stay|stayed|at the hostel
Where|your parents|camp|camped|last August
`).map(([w, s, base, past, rest]) => ({ w, s, base, past, rest }));
// Fragen mit be: Fragewort|was/were|Subjekt|Rest
const BEFRAGEN = zeilen(`
Where|were|you|yesterday afternoon
Why|was|Ben|late this morning
How|was|your holiday|last year
Where|were|your keys|an hour ago
Who|was|that boy|at the station yesterday
Why|were|the shops|closed last Monday
What|was|the weather|like on your trip
Where|was|the cat|last night
How old|were|you|five years ago
When|was|the concert|at your school
Why|were|your shoes|wet yesterday
How|were|the pancakes|this morning
Where|were|Lea and Jan|after lunch
What|was|your favourite game|last year
`).map(([w, be, s, rest]) => ({ w, be, s, rest }));

const h = {
  pastNachDid: fehler("past-nach-did", "Schau auf das Verb nach did. Die Vergangenheit steckt schon in did."),
  ohneDid: fehler("frage-ohne-did", "So fragt man im Englischen nicht mit einem Vollverb. Es fehlt ein Hilfswort am Anfang."),
  doFalsch: fehler("do-statt-did", "Die Zeitangabe zeigt die Vergangenheit. Schau auf das Hilfsverb und das Verb."),
  didStellung: fehler("did-falsche-stelle", "Die Reihenfolge stimmt nicht. Das Hilfsverb steht vor dem Subjekt."),
  nichtNot: fehler("verneinung-mit-not", "Ein Vollverb wird nicht nur mit not verneint. Du brauchst ein Hilfsverb."),
  praesens: fehler("verneinung-in-gegenwart", "Das Hilfsverb steht in der Gegenwart. Der Satz ist schon vorbei."),
  mitTo: fehler("did-mit-to", "Zwischen dem Hilfswort und dem Verb steht kein weiteres Wort."),
  wasMitDid: fehler("was-mit-did", "Das Verb be braucht kein did. Es hat eigene Formen für die Vergangenheit."),
  beZahl: fehler("einzahl-mehrzahl-bei-be", "Schau, ob das Subjekt eine Sache ist oder mehrere. Bei you gilt die Form für mehrere."),
  beStellung: fehler("subjekt-vor-be", "In der Frage steht das Verb vor dem Subjekt."),
};
const opt = (text: string, f: Fehler): OptionEntwurf => ({ text, ...f });

const waehlen = eintrag({
  id: "en6-did-waehlen", format: "S", ort: ORT, titel: "Welcher Satz stimmt?",
  beschreibung: "Wähle die richtig gebaute Frage oder Verneinung.",
  stufen: { 1: "Ja-Nein-Fragen", 2: "Verneinung", 3: "Fragewörter und was/were" },
  baue: (rng, stufe, kopf) => {
    const basis = {
      tipps: drei(
        "Bei Vollverben hilft did in Fragen und Verneinungen.",
        "Prüfe zwei Dinge: die Wortstellung und die Form des Verbs.",
        "Nach did und didn’t steht die Grundform. Das Verb be kommt ohne did aus.",
      ),
    };
    if (stufe === 1) {
      const t = rng.pick(TATEN);
      const richtig = `Did ${t.s} ${t.base} ${t.rest}?`;
      const alle = [
        opt(`Did ${t.s} ${t.past} ${t.rest}?`, h.pastNachDid),
        opt(`${gross(t.past)} ${t.s} ${t.rest}?`, h.ohneDid),
        opt(`Do ${t.s} ${t.past} ${t.rest}?`, h.doFalsch),
        opt(`Did ${t.base} ${t.s} ${t.rest}?`, h.didStellung),
      ];
      return auswahl(rng, kopf({
        ...basis, auftrag: "Welche Frage zur Vergangenheit ist richtig gebaut?",
        erklaerung: `„${richtig}“ Die Frage beginnt mit Did, dann folgen Subjekt und Grundform.`,
      }), richtig, rng.next() < 0.5
        // zwei ähnliche Ablenker ohne did, damit die Lösung nicht an der Ähnlichkeit zu erraten ist
        ? [alle[2], opt(`Does ${t.s} ${t.past} ${t.rest}?`, h.doFalsch), rng.pick([alle[1], opt(`Do ${t.s} ${t.base} ${t.rest}?`, h.doFalsch)])]
        : rng.auswahl(alle, 3));
    }
    if (stufe === 2) {
      const t = rng.pick(TATEN.filter((x) => x.s !== "you"));
      const s = gross(t.s);
      const richtig = `${s} didn’t ${t.base} ${t.rest}.`;
      const mehrzahl = ["they", "we", "the girls", "your parents"].includes(t.s);
      const alle = [
        opt(`${s} didn’t ${t.past} ${t.rest}.`, h.pastNachDid),
        opt(`${s} not ${t.past} ${t.rest}.`, h.nichtNot),
        opt(`${s} ${mehrzahl ? "don’t" : "doesn’t"} ${t.base} ${t.rest}.`, h.praesens),
        opt(`${s} didn’t to ${t.base} ${t.rest}.`, h.mitTo),
        opt(`${s} ${t.base} didn’t ${t.rest}.`, h.didStellung),
      ];
      return auswahl(rng, kopf({
        ...basis, auftrag: "Welcher Satz verneint richtig, was schon vorbei ist?",
        erklaerung: `„${richtig}“ Zur Verneinung steht didn’t vor der Grundform.`,
      }), richtig, rng.next() < 0.5
        ? [alle[2], opt(`${s} ${mehrzahl ? "don’t" : "doesn’t"} ${t.past} ${t.rest}.`, h.praesens), rng.pick([alle[1], alle[4]])]
        : rng.auswahl(alle, 3));
    }
    if (rng.next() < 0.5) {
      const t = rng.pick(WFRAGEN);
      const richtig = `${t.w} did ${t.s} ${t.base} ${t.rest}?`;
      const alle = [
        opt(`${t.w} did ${t.s} ${t.past} ${t.rest}?`, h.pastNachDid),
        opt(`${t.w} ${t.s} ${t.past} ${t.rest}?`, h.ohneDid),
        opt(`${t.w} ${t.s} did ${t.base} ${t.rest}?`, h.didStellung),
        opt(`${t.w} do ${t.s} ${t.past} ${t.rest}?`, h.doFalsch),
      ];
      return auswahl(rng, kopf({
        ...basis, auftrag: "Welche Frage mit Fragewort ist richtig?",
        erklaerung: `„${richtig}“ Fragewort, dann did, Subjekt und Grundform.`,
      }), richtig, rng.auswahl(alle, 3));
    }
    const t = rng.pick(BEFRAGEN);
    const richtig = `${t.w} ${t.be} ${t.s} ${t.rest}?`;
    const alle = [
      opt(`${t.w} did ${t.s} be ${t.rest}?`, h.wasMitDid),
      opt(`${t.w} ${t.be === "was" ? "were" : "was"} ${t.s} ${t.rest}?`, h.beZahl),
      opt(`${t.w} ${t.s} ${t.be} ${t.rest}?`, h.beStellung),
      opt(`${t.w} did ${t.s} ${t.be} ${t.rest}?`, h.wasMitDid),
    ];
    return auswahl(rng, kopf({
      ...basis, auftrag: "Welche Frage mit Fragewort ist richtig?",
      erklaerung: `„${richtig}“ Bei be steht was oder were direkt vor dem Subjekt, ohne did.`,
    }), richtig, rng.auswahl(alle, 3));
  },
});

// ---------------------------------------------------------------- Reihenfolge
// Art|Kärtchen mit / getrennt. Art: j = Ja-Nein-Frage, n = Verneinung, w = Fragewort-Frage, b = Frage mit be, z = Zeitangabe vorn
const ORDNEN_1 = `
j|Did|you|watch|the match|yesterday?
j|Did|Mia|feed|her rabbit|this morning?
j|Did|your dad|cook|dinner|last night?
j|Did|the boys|win|their game|on Saturday?
j|Did|you|bring|your camera|to the zoo?
j|Did|Tom|lose|his key|at school?
j|Did|they|visit|the old castle|last summer?
j|Did|Ella|read|the whole book|last week?
j|Did|we|pack|the sun cream|this morning?
j|Did|Ali|call|his grandma|last Sunday?
j|Did|the baby|sleep|well|last night?
j|Did|you|see|the fireworks|on New Year’s Eve?
j|Did|Sara|finish|her drawing|an hour ago?
j|Did|the dog|eat|your shoe|yesterday?
n|I|didn’t|hear|the alarm|this morning.
n|We|didn’t|go|swimming|last week.
n|Leon|didn’t|like|the soup|at lunch.
n|They|didn’t|sleep|in the tent|last night.
n|Aylin|didn’t|wear|a helmet|yesterday.
n|The bus|didn’t|stop|at our street|this morning.
n|My cousin|didn’t|send|a postcard|last summer.
n|You|didn’t|close|the window|an hour ago.
n|Grandpa|didn’t|find|his glasses|yesterday.
n|The cat|didn’t|drink|its milk|this morning.
n|Jonas|didn’t|do|his homework|on Friday.
n|She|didn’t|buy|a ticket|for the ferry.
n|Our team|didn’t|score|a goal|last Saturday.
n|Noah|didn’t|make|his bed|this morning.
`;
const ORDNEN_2 = `
w|Where|did|you|go|last summer?
w|What|did|Mia|buy|at the market?
w|When|did|the film|start|last night?
w|Why|did|Tom|leave|early?
w|What|did|you|do|at the weekend?
w|Where|did|Grandma|find|the old photo?
w|Who|did|you|meet|at the pool?
w|How|did|Ali|get|to the museum?
w|What|did|your friends|see|at the zoo?
w|Why|did|you|call|me yesterday?
w|Where|did|Noah|hide|the present?
w|What|did|we|eat|on the ferry?
w|How long|did|she|stay|at the hostel?
w|Where|did|your parents|camp|last August?
w|When|did|Sam|learn|to swim?
w|Which song|did|the class|sing|at the party?
w|What time|did|you|get up|this morning?
w|How much|did|the tickets|cost|last year?
w|Why|did|the dog|bark|all night?
w|Where|did|Lina|put|her backpack?
w|What|did|the guide|tell|you about the cave?
w|When|did|your uncle|move|to the island?
w|How many shells|did|Ben|collect|yesterday?
w|What|did|Zoe|draw|in art class?
w|Why|did|they|stay|at home?
w|Who|did|Pia|invite|to her party?
w|Where|did|the children|build|their den?
w|Which film|did|you|watch|last night?
`;
const ORDNEN_3 = `
b|Where|were|you|yesterday afternoon?
b|Why|was|Ben|late|this morning?
b|How|was|your holiday|in Italy?
b|Where|were|your keys|an hour ago?
b|Why|were|the shops|closed|last Monday?
b|What|was|the weather|like|on your trip?
b|How old|were|you|five years ago?
b|Why|were|your shoes|wet|yesterday?
b|Who|was|the boy|with the red kite?
b|Where|was|the cat|last night?
b|How|were|the pancakes|at the hostel?
b|When|was|the concert|at your school?
z|Last Sunday|we|didn’t|go|to the park.
z|Yesterday evening|Leo|didn’t|feed|his fish.
z|Last summer|I|didn’t|fly|to Spain.
z|Two days ago|Mum|didn’t|drive|to work.
z|On Friday|they|didn’t|have|a maths test.
z|Last night|the baby|didn’t|sleep|at all.
z|A week ago|Kim|didn’t|know|the answer.
z|This morning|Dad|didn’t|make|breakfast.
w|Why|didn’t|you|answer|my message|yesterday?
w|Why|didn’t|Lea|come|to the party|last week?
w|What|did|your brother|do|two days ago?
w|Where|did|your neighbours|go|three weeks ago?
w|When|did|you|last|see|your cousins?
w|How|did|the girls|win|the race|last Saturday?
w|Who|did|Omar|sit|next to|on the bus?
w|What|did|you|have|for lunch|an hour ago?
`;

const liste = (text: string) => text.trim().split("\n").map((z) => {
  const [art, ...teile] = z.split("|");
  return { art, teile };
});

function typischeFehler(art: string, t: readonly string[]) {
  const tausch = (i: number, j: number) => { const k = [...t]; [k[i], k[j]] = [k[j], k[i]]; return k; };
  if (art === "j") return [{ reihe: tausch(1, 2), fehlercode: "verb-vor-subjekt", hinweis: "Nach Did kommt zuerst, wer etwas tut, dann das Verb." }];
  if (art === "n") return [
    { reihe: [t[0], t[2], t[1], ...t.slice(3)], fehlercode: "didnt-nach-verb", hinweis: "Die Verneinung steht vor dem Verb, nicht danach." },
    { reihe: [t[0], t[1], t[3], t[2], ...t.slice(4)], fehlercode: "verb-ans-ende", hinweis: "Im Englischen bleiben Verb und Objekt zusammen: erst das Verb, dann das Objekt." },
  ];
  if (art === "z") return [{ reihe: [t[0], t[1], t[2], t[4], t[3]], fehlercode: "verb-ans-ende", hinweis: "Nach dem Hilfsverb folgt gleich das Verb, der Rest kommt danach." }];
  return [
    { reihe: tausch(1, 2), fehlercode: art === "b" ? "subjekt-vor-be" : "subjekt-vor-did", hinweis: "In der Frage steht nach dem Fragewort zuerst das Hilfsverb oder be, dann das Subjekt." },
  ];
}

const ordnen = eintrag({
  id: "en6-did-ordnen", format: "R", ort: ORT, titel: "Sätze bauen",
  beschreibung: "Bringe die Wörter einer Frage oder Verneinung in die richtige Reihenfolge.",
  stufen: { 1: "Ja-Nein-Fragen und Verneinung", 2: "Fragewörter", 3: "was/were, Zeit vorn und lange Fragen" },
  baue: (rng, stufe, kopf) => {
    const s = rng.pick(liste(stufe === 1 ? ORDNEN_1 : stufe === 2 ? ORDNEN_2 : ORDNEN_3));
    const satz = s.teile.join(" ");
    return reihe(rng, kopf({
      auftrag: "Lege die Kärtchen zu einem richtigen Satz.",
      tipps: drei(
        "Der Großbuchstabe zeigt den Anfang, Punkt oder Fragezeichen das Ende.",
        "Überlege: Ist es eine Frage mit Fragewort, eine Ja-Nein-Frage oder eine Verneinung?",
        "Fragen: Fragewort, Hilfsverb oder be, Subjekt, Rest. Verneinung: Subjekt, didn’t, Grundform, Rest.",
      ),
      erklaerung: `Richtig ist: ${satz}`,
    }), s.teile, { sprache: "en", falsch: typischeFehler(s.art, s.teile) });
  },
});

// ---------------------------------------------------------------- Umformen
// Subjekt|Grundform|Vergangenheit|Rest
const VERNEINEN_1 = zeilen(`
Mia|play|played|chess yesterday
Tom|watch|watched|the news last night
We|visit|visited|the museum on Sunday
Leon|clean|cleaned|his room last week
Aylin|help|helped|in the kitchen
I|like|liked|the new film
The girls|dance|danced|at the party
Ben|call|called|his friend
Sara|paint|painted|the fence
They|camp|camped|by the river
Grandpa|cook|cooked|lunch yesterday
The dog|jump|jumped|into the pond
My sister|start|started|the game
Ali|open|opened|the present
Emma|wait|waited|for the bus
Jonas|wash|washed|his bike
We|listen|listened|to the radio
Nele|study|studied|for the test
The bus|stop|stopped|at the school
Omar|carry|carried|the bags
Ida|try|tried|the cake
Kim|enjoy|enjoyed|the trip
Max|hurry|hurried|home
The baby|cry|cried|last night
Lou|plan|planned|the picnic
Finn|drop|dropped|the plate
Noor|bake|baked|a pie
Jan|arrive|arrived|on time
`);
const VERNEINEN_2 = zeilen(`
Zoe|go|went|to the zoo
My dad|see|saw|the sign
We|have|had|a tent
Lina|take|took|the train
The cat|eat|ate|the fish
I|buy|bought|a postcard
Pia|make|made|a sandcastle
Uncle Jo|come|came|to dinner
Sam|get|got|a new bike
Mum|write|wrote|a note
Ella|find|found|the key
Kemal|give|gave|me his torch
They|swim|swam|in the sea
Jo|run|ran|to the station
The boys|drink|drank|the juice
Mila|sleep|slept|well
Eli|leave|left|early
Aunt Bea|tell|told|us the story
Tim|bring|brought|his map
Ole|ride|rode|the pony
`);
const BE_VERNEINEN = zeilen(`
She was at home yesterday.|She ___ at home yesterday.|wasn’t
The lake was cold.|The lake ___ cold.|wasn’t
We were in the city last week.|We ___ in the city last week.|weren’t
The tickets were cheap.|The tickets ___ cheap.|weren’t
I was late this morning.|I ___ late this morning.|wasn’t
You were at the pool.|You ___ at the pool.|weren’t
The film was boring.|The film ___ boring.|wasn’t
My shoes were new.|My shoes ___ new.|weren’t
It was windy on Monday.|It ___ windy on Monday.|wasn’t
The children were tired.|The children ___ tired.|weren’t
`);
// Aussage|Frage mit ___|Lösung|Subjekt|Vergangenheit|Grundform
const FRAGEN = zeilen(`
Tom ate pasta for lunch.|What ___ for lunch?|did Tom eat|Tom|ate|eat
Mia went to the cinema.|Where ___?|did Mia go|Mia|went|go
We saw a seal at the beach.|What ___ at the beach?|did you see|you|saw|see
Ben bought a torch for the trip.|What ___ for the trip?|did Ben buy|Ben|bought|buy
Aylin met her cousin yesterday.|Who ___ yesterday?|did Aylin meet|Aylin|met|meet
The train left at noon.|When ___?|did the train leave|the train|left|leave
Grandma made a blanket.|What ___?|did Grandma make|Grandma|made|make
Leon found a coin in the sand.|What ___ in the sand?|did Leon find|Leon|found|find
They slept in a barn.|Where ___?|did they sleep|they|slept|sleep
Sam took the bus because it rained.|Why ___ the bus?|did Sam take|Sam|took|take
Ella drew a lighthouse.|What ___?|did Ella draw|Ella|drew|draw
The dog ran into the forest.|Where ___?|did the dog run|the dog|ran|run
Jonas came home at six.|When ___ home?|did Jonas come|Jonas|came|come
Lina lost her scarf at the station.|Where ___ her scarf?|did Lina lose|Lina|lost|lose
Mum drove to the airport.|Where ___?|did Mum drive|Mum|drove|drive
Ali won a board game.|What ___?|did Ali win|Ali|won|win
Noor wrote to her pen friend.|Who ___ to?|did Noor write|Noor|wrote|write
The guide told us a story.|What ___ you?|did the guide tell|the guide|told|tell
Pia rode a horse on the farm.|What ___ on the farm?|did Pia ride|Pia|rode|ride
Kim sang a song at the party.|What ___ at the party?|did Kim sing|Kim|sang|sing
Jan swam in the pool.|Where ___?|did Jan swim|Jan|swam|swim
Emma got a kite for her birthday.|What ___ for her birthday?|did Emma get|Emma|got|get
Zoe gave the map to Tim.|Who ___ the map to?|did Zoe give|Zoe|gave|give
Dad broke the handle by accident.|What ___ by accident?|did Dad break|Dad|broke|break
Max wore a red cap.|What ___?|did Max wear|Max|wore|wear
Ida fed the goats in the morning.|When ___ the goats?|did Ida feed|Ida|fed|feed
Our team lost because it was tired.|Why ___?|did our team lose|our team|lost|lose
Omar stayed at a youth hostel.|Where ___?|did Omar stay|Omar|stayed|stay
`);

/** Verben, die inhaltlich auch passen würden, aber nicht im Aussagesatz stehen */
const ANDERES_VERB: Readonly<Record<string, readonly string[]>> = {
  eat: ["have"], drive: ["go"], go: ["drive", "walk"], buy: ["get"], get: ["receive"], come: ["get", "arrive"], run: ["go"],
  swim: ["go"], leave: ["go"], meet: ["see"], stay: ["sleep"], sleep: ["stay"], take: ["catch"], make: ["knit", "sew"], sing: ["perform"],
};

/** Fürwörter, die statt des Subjekts auch richtig sind */
const FUERWORT: Readonly<Record<string, readonly string[]>> = {
  Tom: ["he"], Ben: ["he"], Leon: ["he"], Jonas: ["he"], Ali: ["he"], Dad: ["he"], Max: ["he"], Omar: ["he"],
  Mia: ["she"], Aylin: ["she"], Grandma: ["she"], Ella: ["she"], Lina: ["she"], Mum: ["she"], Pia: ["she"], Emma: ["she"], Zoe: ["she"], Ida: ["she"],
  Sam: ["he", "she"], Noor: ["she", "he"], Kim: ["she", "he"], Jan: ["he", "she"],
  you: ["we"], "the train": ["it"], "the dog": ["it", "he", "she"], "the guide": ["he", "she"], "our team": ["we", "they", "it", "the team", "your team"],
};

function verneinFehler(sub: string, base: string, past: string): [string, Fehler][] {
  const praes = ["We", "I", "They", "The girls", "The boys"].includes(sub) ? "don’t" : "doesn’t";
  return [
    [`didn’t ${past}`, fehler("past-nach-did", "Die Vergangenheit steckt schon in didn’t. Welche Form braucht das Verb dann?")],
    [`did not ${past}`, fehler("past-nach-did", "Die Vergangenheit steckt schon in did. Welche Form braucht das Verb dann?")],
    [`${praes} ${base}`, fehler("verneinung-in-gegenwart", "Dein Hilfsverb steht in der Gegenwart. Der Satz ist schon vorbei.")],
    [`not ${past}`, fehler("verneinung-mit-not", "Ein Vollverb wird nicht nur mit not verneint. Du brauchst ein Hilfsverb.")],
    [`${past} not`, fehler("verneinung-mit-not", "Ein Vollverb wird nicht nur mit not verneint. Du brauchst ein Hilfsverb davor.")],
    [`not ${base}`, fehler("verneinung-mit-not", "Es fehlt das Hilfsverb vor not.")],
    [`didnt ${base}`, fehler("apostroph-fehlt", "Fast richtig. Bei der Kurzform fehlt ein Zeichen.")],
    [`wasn’t ${base}`, fehler("was-statt-did", "Ein Vollverb wird nicht mit was verneint.")],
  ];
}

const umformen = eintrag({
  id: "en6-did-umformen", format: "W", ort: ORT, titel: "Verneinen und fragen",
  beschreibung: "Forme Sätze im simple past in Verneinungen oder Fragen um.",
  stufen: { 1: "regelmäßige Verben verneinen", 2: "unregelmäßige Verben und be verneinen", 3: "Fragen stellen" },
  baue: (rng, stufe, kopf) => {
    if (stufe === 3) {
      const [aussage, frage, loesung, s, past, base] = rng.pick(FRAGEN);
      return wort(kopf({
        auftrag: "Frage nach dem fehlenden Teil. Benutze das Verb aus dem ersten Satz.",
        tipps: drei("Die Frage hat nach dem Fragewort eine feste Reihenfolge.", "Du brauchst ein Hilfsverb, das Subjekt und das Verb.", "Nach did steht das Subjekt und dann die Grundform."),
        erklaerung: `Nach dem Fragewort: did, Subjekt, Grundform. Hier: „${loesung}“.`,
      }), "en", [loesung, ...(FUERWORT[s] ?? []).map((f) => `did ${f} ${base}`)], {
        reiz: { art: "text", text: `${aussage}\n${frage}`, sprache: "en" },
        falsch: falscheWoerter([loesung, ...(FUERWORT[s] ?? []).map((f) => `did ${f} ${base}`)], [
          ...(ANDERES_VERB[base] ?? []).flatMap((v) => [s, ...(FUERWORT[s] ?? [])].map((wer): [string, Fehler] => [`did ${wer} ${v}`, fehler("anderes-verb", "Die Frage ist gut gebaut. Nimm aber das Verb aus dem ersten Satz.")])),
          [`did ${s} ${past}`, fehler("past-nach-did", "Die Vergangenheit steckt schon in did. Welche Form braucht das Verb dann?")],
          [`${s} ${past}`, fehler("frage-ohne-did", "Für diese Frage brauchst du ein Hilfsverb vor dem Subjekt.")],
          [`${past} ${s}`, fehler("frage-ohne-did", "Ein Vollverb rückt nicht vor das Subjekt. Nutze ein Hilfsverb.")],
          [`${s} did ${base}`, fehler("subjekt-vor-did", "Die Reihenfolge stimmt nicht. Was steht in einer Frage zuerst?")],
          [`does ${s} ${base}`, fehler("do-statt-did", "Dein Hilfsverb steht in der Gegenwart. Der Satz ist vorbei.")],
          [`do ${s} ${base}`, fehler("do-statt-did", "Dein Hilfsverb steht in der Gegenwart. Der Satz ist vorbei.")],
          [`was ${s} ${base}`, fehler("was-statt-did", "Ein Vollverb wird nicht mit was gefragt.")],
        ]),
      });
    }
    const tipps = drei(
      "Der neue Satz soll das Gegenteil sagen und bleibt in der Vergangenheit.",
      "Schau, ob der Satz ein Vollverb oder das Verb be hat.",
      "Vollverb: ein Hilfsverb mit not und dahinter die Grundform. Bei be hängst du not direkt an.",
    );
    const auftrag = "Verneine den Satz. Schreibe in die Lücke.";
    if (stufe === 2 && rng.next() < 0.33) {
      const [satz, luecke, form] = rng.pick(BE_VERNEINEN);
      const lang = form === "wasn’t" ? "was not" : "were not";
      const andere = form === "wasn’t" ? "weren’t" : "wasn’t";
      return wort(kopf({
        auftrag, tipps,
        erklaerung: `be wird ohne did verneint: „${form}“ oder „${lang}“.`,
      }), "en", [form, lang], {
        reiz: { art: "text", text: `${satz}\n${luecke}`, sprache: "en" },
        falsch: falscheWoerter([form, lang], [
          ["didn’t be", fehler("did-mit-be", "Das Verb be braucht kein did.")],
          ["did not be", fehler("did-mit-be", "Das Verb be braucht kein did.")],
          [andere, fehler("einzahl-mehrzahl-bei-be", "Schau, ob das Subjekt eine Sache ist oder mehrere. Bei you gilt die Form für mehrere.")],
          ["isn’t", fehler("be-in-gegenwart", "Diese Form steht in der Gegenwart.")],
          ["aren’t", fehler("be-in-gegenwart", "Diese Form steht in der Gegenwart.")],
          [form.replace("’", ""), fehler("apostroph-fehlt", "Fast richtig. Bei der Kurzform fehlt ein Zeichen.")],
        ]),
      });
    }
    const [s, base, past, rest] = rng.pick(stufe === 1 ? VERNEINEN_1 : VERNEINEN_2);
    const loesungen = [`didn’t ${base}`, `did not ${base}`];
    return wort(kopf({
      auftrag, tipps,
      erklaerung: `Ein Vollverb wird mit didn’t und der Grundform verneint: „didn’t ${base}“.`,
    }), "en", loesungen, {
      reiz: { art: "text", text: `${s} ${past} ${rest}.\n${s} ___ ${rest}.`, sprache: "en" },
      falsch: falscheWoerter(loesungen, verneinFehler(s, base, past)),
    });
  },
});

export const EINTRAEGE_3: readonly Katalogeintrag[] = [signal, waehlen, ordnen, umformen];

export const TAGS_3: Readonly<Record<string, string>> = {
  "frage-ohne-did": "Frage ohne did",
  "do-statt-did": "do statt did",
  "did-falsche-stelle": "did an falscher Stelle",
  "verneinung-mit-not": "Verneinung nur mit not",
  "verneinung-in-gegenwart": "Verneinung in der Gegenwart",
  "was-mit-did": "did bei was/were",
  "subjekt-vor-be": "Frage ohne Umstellung bei be",
  "verb-vor-subjekt": "Verb vor dem Subjekt",
  "didnt-nach-verb": "didn’t nach dem Verb",
  "verb-ans-ende": "Verb an deutsche Stelle",
  "subjekt-vor-did": "Subjekt vor did",
  "apostroph-fehlt": "Apostroph vergessen",
  "anderes-verb": "Anderes Verb benutzt",
  "did-mit-to": "to nach didn’t",
  "was-statt-did": "was statt did",
};
