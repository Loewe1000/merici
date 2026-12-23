// en6-1-4 Wortschatz: Ferien und Freizeit (eigene Alltagswörter)
import { auswahl, drei, koerbe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falscheWoerter, fehler, type Fehler, type Texte } from "./en6-1-hilfen";
import type { Kopf } from "@app/src/content/sprache/bau";
import type { Zufall } from "@app/src/content/sprache/zufall";

const ORT = "en6-1-4";

// Englisch|Deutsch|Gruppe|Umschreibung (leer = keine)
interface Vokabel { en: string; de: string; gruppe: string; def: string; auch: readonly string[] }
const vokabeln = (text: string): Vokabel[] => text.trim().split("\n").map((z) => {
  const [en, de, gruppe, def, auch] = z.split("|");
  return { en, de, gruppe, def, auch: auch ? auch.split(",") : [] };
});

const WOERTER = vokabeln(`
tent|das Zelt|camping|You sleep in it outside. It is made of cloth and has poles.|
sleeping bag|der Schlafsack|camping|It keeps you warm at night when you sleep outdoors.|
torch|die Taschenlampe|camping|You switch it on to see in the dark.|flashlight
campfire|das Lagerfeuer|camping|People sit around it at night and it keeps them warm.|camp fire
backpack|der Rucksack|camping|You carry your things in it on your back.|rucksack
map|die Landkarte|reisen|It shows you streets, rivers and towns. It helps you find the way.|
ticket|die Fahrkarte, die Eintrittskarte|reisen|You buy it before you get on a train or go into a show.|
suitcase|der Koffer|reisen|You pack your clothes in it when you travel. It often has wheels.|case
platform|der Bahnsteig|reisen|People wait there for the train.|
ferry|die Fähre|reisen|It is a ship that takes people and cars across water.|
airport|der Flughafen|reisen|Planes take off and land there.|
journey|die Reise|reisen|Going from one place to another, often a long way.|trip
luggage|das Gepäck|reisen|All the bags and cases you take with you.|baggage
postcard|die Postkarte|reisen|You write on it and send it from your holiday. It has a picture.|
beach|der Strand|meer|Sand or stones next to the sea where people relax.|
towel|das Handtuch|meer|You dry yourself with it after swimming.|
shell|die Muschel|meer|A sea animal lived in it. You find it in the sand.|seashell,sea shell
sunglasses|die Sonnenbrille|meer|You wear them to protect your eyes on a bright day.|
sandcastle|die Sandburg|meer|Children build it on the beach with a bucket.|sand castle
lighthouse|der Leuchtturm|meer|A tall tower with a bright lamp that warns ships.|
wave|die Welle|meer|Moving water that rolls towards the shore.|
bucket|der Eimer|meer|You carry water or sand in it. It has a handle.|pail
castle|die Burg|ausflug|A big old stone building where kings or knights lived.|
museum|das Museum|ausflug|You go there to look at old or interesting things.|
waterfall|der Wasserfall|ausflug|Water that drops from a high rock.|
cave|die Höhle|ausflug|A large hole in a rock or under the ground.|
forest|der Wald|ausflug|A large area with lots of trees.|wood,woods
mountain|der Berg|ausflug|A very high piece of land with a peak.|
island|die Insel|ausflug|Land with water all around it.|
playground|der Spielplatz|ausflug|Children play there on swings and slides.|
library|die Bücherei|ausflug|You borrow books there.|
bridge|die Brücke|ausflug|You walk or drive over it to cross a river.|
kite|der Drachen (zum Fliegen)|hobby|It flies in the wind on a long string.|
skates|die Schlittschuhe|hobby|You wear them on your feet to move over ice.|ice skates
helmet|der Helm|hobby|It protects your head when you ride a bike.|
board game|das Brettspiel|hobby|You play it at a table with dice and small figures.|
hobby|das Hobby|hobby|Something you like doing in your free time.|
paintbrush|der Pinsel|hobby|It has soft hairs. You use it with paints.|brush,paint brush
drum|die Trommel|hobby|A round instrument that you hit to make a beat.|
puzzle|das Puzzle|hobby|Many small pieces that you fit together to make a picture.|jigsaw,jigsaw puzzle
`);

const MEHRZAHL = new Set(["sunglasses", "skates"]);
const artikelFormen = (v: Vokabel): string[] => {
  const basis = [v.en, ...v.auch];
  const art = basis.flatMap((w) => MEHRZAHL.has(v.en)
    ? [`the ${w}`, `a pair of ${w}`]
    : v.en === "luggage" ? [`the ${w}`] : [`${/^[aeiou]/.test(w) ? "an" : "a"} ${w}`, `the ${w}`]);
  return [...basis, ...art];
};

// ---------------------------------------------------------------- Zuordnen
const paare = eintrag({
  id: "en6-wort-paare", format: "Z", ort: ORT, titel: "Ferienwörter zuordnen",
  beschreibung: "Ordne englische Wörter rund um Ferien und Freizeit zu.",
  stufen: { 1: "Deutsch zu Englisch", 2: "mehr Paare", 3: "Umschreibung zu Wort" },
  baue: (rng, stufe, kopf) => {
    const verben = rng.auswahl(WOERTER, stufe === 2 ? 5 : 4);
    const links = (v: Vokabel) => (stufe === 3 ? v.def : v.de);
    const z = zuordnen(rng, kopf({
      auftrag: stufe === 3 ? "Welches Wort wird hier beschrieben?" : "Welches englische Wort gehört dazu?",
      tipps: drei("Beginne mit den Paaren, die du sicher weißt.", "Sprich die englischen Wörter leise aus. Manche klingen ähnlich wie im Deutschen.", stufe === 3 ? "Suche in der Beschreibung ein Schlüsselwort: Wo benutzt man das, und was tut man damit?" : "Stell dir zu jeder Karte ein Bild vor und schließe übrige Wörter aus."),
      erklaerung: `Diese Wörter gehören zusammen: ${verben.map((v) => `${v.de} = ${v.en}`).join(", ")}.`,
    }), verben.map((v) => ({ links: links(v), rechts: v.en })), { koepfe: [stufe === 3 ? "Beschreibung" : "Deutsch", "Englisch"] });
    return {
      ...z,
      hinweise: Object.fromEntries(z.links.map((k) => [k.id, stufe === 3 ? "Lies die Beschreibung noch einmal und überlege, wozu man die Sache braucht." : `Was ist mit „${k.text}“ gemeint? Stell dir die Sache vor und prüfe die englische Karte.`])),
    };
  },
});

// ---------------------------------------------------------------- go, play, take
const AKTIVITAETEN: Readonly<Record<string, readonly string[]>> = {
  go: ["swimming", "hiking", "cycling", "camping", "sailing", "fishing", "shopping", "skiing", "skating", "surfing", "climbing", "riding", "for a walk", "to the cinema"],
  play: ["cards", "chess", "football", "table tennis", "volleyball", "badminton", "the piano", "the guitar", "basketball", "hide-and-seek", "tennis", "board games", "the drums", "hockey"],
  take: ["photos", "a break", "a nap", "a shower", "the train", "the bus", "a boat trip", "a taxi", "notes", "a seat"],
};
const VERBHINWEIS: Readonly<Record<string, string>> = {
  go: "Go steht oft vor einer Tätigkeit mit ing oder vor einem Ziel. Passt das hier?",
  play: "Play steht vor Spielen, Ballsportarten und Instrumenten. Passt das hier?",
  take: "Take steht zum Beispiel vor Fotos, Pausen oder Verkehrsmitteln. Passt das hier?",
};

const VERGANGEN: Readonly<Record<string, string>> = { go: "went", play: "played", take: "took" };
const WOFUER: Readonly<Record<string, string>> = { go: "Tätigkeiten auf ing und Ziele", play: "Spiele, Ballsport und Instrumente", take: "Fotos, Pausen und Fahrten" };

/** Stufe 3: zwei Verben, je in Gegenwart und Vergangenheit. Jede Karte ist ein Satz, Verb und Zeit müssen stimmen. */
function verbSaetze(rng: Zufall, kopf: (t: Texte) => Kopf) {
  const verben = rng.auswahl(["go", "play", "take"], 2);
  const namen = verben.flatMap((v) => [v, VERGANGEN[v]]);
  const karten = verben.flatMap((v) => {
    const taten = rng.auswahl(AKTIVITAETEN[v], 4);
    return taten.map((tat, i) => (i < 2
      ? { text: `${rng.pick(["Every week we", "On Mondays we", "We often"])} ___ ${tat}.`, korb: v }
      : { text: `${rng.pick(["Yesterday we", "Last week we", "Two days ago we"])} ___ ${tat}.`, korb: VERGANGEN[v] }));
  });
  return koerbe(rng, kopf({
    auftrag: "Welches Wort passt in die Lücke? Achte auf Verb und Zeit und sortiere die Sätze.",
    tipps: drei("Entscheide bei jedem Satz zwei Dinge nacheinander.", "Suche zuerst das Verb, das zur Tätigkeit passt.", "Prüfe dann den Satzanfang: Passiert es immer wieder oder ist es schon vorbei?"),
    erklaerung: `${verben.map((v) => `${v} wird in der Vergangenheit zu ${VERGANGEN[v]}`).join(", ")}. Der Satzanfang zeigt die Zeit, die Tätigkeit das Verb.`,
  }), namen, karten, {
    sprache: "en",
    hinweiseKorb: Object.fromEntries(verben.flatMap((v) => [
      [v, `Hier liegen Sätze über Wiederholtes: ${WOFUER[v]}. Prüfe Zeit und Tätigkeit.`],
      [VERGANGEN[v], `Hier liegen Sätze über Vergangenes: ${WOFUER[v]}. Prüfe Zeit und Tätigkeit.`],
    ])),
  });
}

const verbKoerbe = eintrag({
  id: "en6-wort-verben", format: "Z", ort: ORT, titel: "go, play oder take?",
  beschreibung: "Sortiere Freizeitwörter zum passenden Verb.",
  stufen: { 1: "sechs Wörter", 2: "acht Wörter", 3: "ganze Sätze: Verb und Zeit" },
  baue: (rng, stufe, kopf) => {
    if (stufe === 3) return verbSaetze(rng, kopf);
    const je = stufe === 1 ? [2, 2, 2] : [3, 3, 2];
    const namen = ["go", "play", "take"];
    const karten = namen.flatMap((n, i) => rng.auswahl(AKTIVITAETEN[n], je[i]).map((text) => ({ text, korb: n })));
    return koerbe(rng, kopf({
      auftrag: "Welches Verb passt davor? Sortiere die Wörter.",
      tipps: drei("Sprich jedes Wort mit jedem der drei Verben.", "Eines der Verben passt zu Spielen und Instrumenten.", "Wörter auf ing sind meist Tätigkeiten, zu denen man sich aufmacht."),
      erklaerung: "go bei Aktivitäten auf -ing, play bei Spielen und Instrumenten, take bei Fotos, Pausen und Fahrzeugen.",
    }), namen, karten, {
      sprache: "en",
      hinweiseKorb: Object.fromEntries(namen.map((n) => [n, VERBHINWEIS[n]])),
    });
  },
});

// ---------------------------------------------------------------- Lücke wählen
// Satz mit ___|richtig|drei Ablenker
interface Luecke { satz: string; richtig: string; falsch: readonly string[] }
const luecken = (text: string): Luecke[] => text.trim().split("\n").map((z) => {
  const [satz, richtig, ...falsch] = z.split("|");
  return { satz, richtig, falsch };
});

const LUECKEN_1 = luecken(`
We slept in a ___ at the campsite.|tent|towel|ticket|bridge
I dried myself with a big ___ after swimming.|towel|tent|map|drum
It was dark, so Dad switched on his ___.|torch|shell|kite|ticket
Mum packed our clothes in a ___.|suitcase|kite|lighthouse|cave
We looked at the ___ to find the way.|map|towel|helmet|shell
You need a ___ to ride on this train.|ticket|bucket|torch|wave
Wear a ___ when you ride your bike.|helmet|puzzle|postcard|towel
The children built a ___ on the beach.|sandcastle|sleeping bag|library|platform
I found a pretty ___ in the sand.|shell|airport|museum|library
The ___ flew high in the strong wind.|kite|cave|library|bridge
We sat around the ___ to get warm and sang songs.|campfire|platform|suitcase|paintbrush
I borrowed two books from the ___.|library|waterfall|campfire|lighthouse
The train leaves from ___ three.|platform|island|wave|puzzle
We crossed the river on an old ___.|bridge|towel|shell|drum
Grandma wrote a few lines on a ___ and sent it from her holiday.|postcard|waterfall|cave|lighthouse
The knights lived in a huge ___ with stone walls and towers.|castle|ticket|tent|wave
Lots of trees grow in the ___.|forest|suitcase|platform|torch
The sun was bright, so I put on my ___.|sunglasses|skates|drum|luggage
She put on her ___ and went on the ice.|skates|towels|drums|postcards
He carried water in a small ___.|bucket|ticket|map|kite
We climbed up the ___ and saw the whole valley.|mountain|puzzle|postcard|ticket
There is no bridge, so we took the ___ across the water to the island.|ferry|platform|library|cave
We checked in at the ___ and then watched our plane arrive.|airport|library|cave|playground
It was dark and wet inside the ___ in the rock.|cave|kite|ticket|postcard
We played on the slides at the ___.|playground|suitcase|platform|shell
`);
const LUECKEN_2 = luecken(`
The ferry was late, so our ___ took all day.|journey|hobby|puzzle|postcard
Painting is my favourite ___.|hobby|journey|luggage|platform
The ___ warned the ships about the rocks.|lighthouse|library|museum|playground
A big ___ from the sea knocked over our sandcastle.|wave|library|cave|postcard
We saw old swords and coins in glass cases at the ___.|museum|waterfall|playground|beach
You can only get to the ___ by boat.|island|library|puzzle|playground
The water of the ___ fell loudly onto the rocks.|waterfall|campfire|sandcastle|board game
We put all our ___ in the back of the car.|luggage|waves|islands|forests
I rolled up my ___ and tied it to my backpack.|sleeping bag|lighthouse|waterfall|bridge
She put her sandwiches and water in her ___.|backpack|postcard|torch|shell
On rainy days we play a ___ with dice.|board game|sleeping bag|suitcase|lighthouse
Only one piece of the ___ was missing.|puzzle|helmet|ferry|towel
He hit the ___ with two sticks and played a loud beat.|drum|kite|bridge|shell
Dip your ___ into the blue paint.|paintbrush|torch|ticket|suitcase
We showed our ___ to the man at the door of the cinema.|tickets|towels|shells|skates
Do not forget to buy your ___ before you get on the train.|ticket|wave|forest|cave
The ___ showed us where the campsite was.|map|bucket|drum|towel
We walked through the ___ and heard the birds.|forest|suitcase|ticket|helmet
At night we saw the stars through the opening of our ___.|tent|castle|library|museum
Our ___ landed at the airport at noon.|plane|ferry|bike|kite
We rode our ___ along the river path.|bikes|ferries|drums|shells
Tim lay on the ___ and listened to the sea.|beach|postcard|ceiling|puzzle
We pushed our bikes over the little ___ above the stream.|bridge|wave|postcard|sleeping bag
Don’t forget your ___. You will be wet after your swim.|towel|drum|kite|map
I wrote my friend’s address on the ___ and posted it.|postcard|wave|torch|campfire
`);
const LUECKEN_3 = luecken(`
It was very dark on the way to the toilets, so we took a ___ with us to light the path.|torch|tent|sleeping bag|map
At night in the tent my feet were cold because my ___ was too thin.|sleeping bag|backpack|map|torch
The small boat could not leave the harbour until the ___ got smaller.|waves|shells|sandcastles|towels
We had to wait on the ___ for an hour because of the late train.|platform|ticket|map|postcard
I lost my ___, so I had to buy a new one before we went into the show.|ticket|suitcase|platform|journey
We got lost because nobody had brought a ___.|map|ticket|suitcase|postcard
The sun hurt my eyes because I had forgotten my ___.|sunglasses|towels|buckets|shells
There was no wind at all, so our ___ stayed on the ground.|kite|drum|puzzle|helmet
The river was deep, but we crossed it on a stone ___.|bridge|cave|castle|mountain
We carried our ___ up the stairs because the lift was broken.|luggage|platforms|ferries|airports
Grandpa could not see the ships until the ___ switched on its lamp.|lighthouse|sandcastle|shell|bucket
We stood so close to the ___ that the spray made our clothes wet.|waterfall|castle|library|playground
We could not light the ___ because the wood was wet.|campfire|tent|backpack|sleeping bag
The guide led us through a narrow hole in the rock into a dark ___.|cave|castle|library|playground
At the ___ the children asked about the history of the old armour.|museum|playground|waterfall|bridge
We returned the books to the ___ before closing time.|library|castle|waterfall|playground
I had to carry my ___ because one of its wheels was broken.|suitcase|ticket|map|postcard
The little boy cried because a wave washed away his ___.|sandcastle|lighthouse|beach|wave
Mum took the ___ because we did not want to drive around the lake.|ferry|platform|suitcase|postcard
The pond was frozen, so we put on our ___ with the sharp blades.|skates|helmets|sunglasses|kites
To stay safe on the bike, Ben never forgets his ___.|helmet|drum|puzzle|kite
The painting went wrong because her ___ was too thick.|paintbrush|drum|puzzle|kite
She put her shells into a ___ and carried them home.|bucket|lighthouse|wave|shell
Noah learned to play the ___ during the summer holidays.|drum|kite|helmet|paintbrush
Because it rained all week, we finished a ___ with a thousand pieces.|puzzle|helmet|kite|drum
`);

/** Wörter der Lückensätze, die nicht in der Liste oben stehen */
const WEITERE: Readonly<Record<string, string>> = { plane: "das Flugzeug", bike: "das Fahrrad", ceiling: "die Zimmerdecke", "mountain top": "der Berggipfel" };

/** Was das Wort bedeutet, als Satz; Mehrzahlformen der Liste werden erkannt */
function bedeutung(w: string): string {
  const de = (en: string) => WOERTER.find((v) => v.en === en)?.de ?? WEITERE[en];
  const direkt = de(w);
  if (direkt) return `„${w}“ heißt „${direkt}“.`;
  const einzahl = [w.replace(/ies$/, "y"), w.replace(/s$/, "")].find((e) => e !== w && de(e));
  if (!einzahl) throw new Error(`bedeutung: unbekanntes Wort ${w}`);
  return `„${w}“ ist die Mehrzahl von „${einzahl}“ (${de(einzahl)}).`;
}

const waehlen = eintrag({
  id: "en6-wort-waehlen", format: "S", ort: ORT, titel: "Welches Wort passt?",
  beschreibung: "Ergänze den Satz mit dem passenden Wort.",
  stufen: { 1: "kurze Sätze", 2: "mehr Wörter", 3: "Zusammenhänge verstehen" },
  baue: (rng, stufe, kopf) => {
    const l = rng.pick(stufe === 1 ? LUECKEN_1 : stufe === 2 ? LUECKEN_2 : LUECKEN_3);
    return auswahl(rng, kopf({
      auftrag: "Welches Wort passt in die Lücke?",
      tipps: drei("Lies den ganzen Satz, auch den Teil nach der Lücke.", "Überlege, was man an diesem Ort oder bei dieser Tätigkeit braucht oder sieht.", "Setze jedes Wort einzeln ein und prüfe, ob der Satz dann wirklich Sinn ergibt."),
      erklaerung: `${bedeutung(l.richtig)} Das passt zum Sinn des ganzen Satzes.`,
    }), l.richtig, l.falsch.map((text) => ({ text, fehlercode: "wort-passt-nicht", hinweis: `${bedeutung(text)} Ergibt der Satz damit wirklich Sinn?` })), { reiz: { art: "text", text: l.satz, sprache: "en" } });
  },
});

// ---------------------------------------------------------------- Schreiben
function wortFehler(v: Vokabel, gesucht: string): [string, Fehler][] {
  const deutsch = fehler("deutsches-wort", "Das ist das deutsche Wort. Gesucht ist die englische Übersetzung.");
  const out: [string, Fehler][] = v.de.replace(/ \(.*\)$/, "").split(", ").map((d) => [d.replace(/^(der|die|das) /, ""), deutsch]);
  if (!MEHRZAHL.has(v.en) && v.en !== "luggage") out.push([`${gesucht}s`, fehler("mehrzahl-statt-einzahl", "Du hast die Mehrzahl geschrieben. Gesucht ist die Einzahl.")]);
  if (gesucht.includes(" ")) out.push([gesucht.replace(" ", ""), fehler("zwei-woerter", "Prüfe, ob das Wort getrennt oder zusammen geschrieben wird.")]);
  return out;
}

const SCHREIBBAR = WOERTER.filter((v) => v.en !== "hobby");

const schreiben = eintrag({
  id: "en6-wort-schreiben", format: "W", ort: ORT, titel: "Ferienwörter schreiben",
  beschreibung: "Schreibe das englische Wort.",
  stufen: { 1: "mit erstem Buchstaben", 2: "nur das deutsche Wort", 3: "aus der Umschreibung" },
  baue: (rng, stufe, kopf) => {
    const v = rng.pick(SCHREIBBAR);
    const loesungen = artikelFormen(v);
    const erster = v.en.charAt(0);
    const reiz = stufe === 3 ? v.def : v.de;
    return wort(kopf({
      auftrag: stufe === 1 ? `Wie heißt das auf Englisch? Das Wort beginnt mit „${erster}“.` : stufe === 2 ? "Wie heißt das auf Englisch?" : `Welches Wort ist gemeint? Es beginnt mit „${erster}“.`,
      tipps: drei(
        stufe === 3 ? "Suche in der Beschreibung, wozu man die Sache braucht oder wo sie ist." : "Stell dir die Sache vor und denk an Ferien oder Freizeit.",
        `Das Wort hat ${v.en.replace(/ /g, "").length} Buchstaben${v.en.includes(" ") ? " und besteht aus zwei Teilen" : ""}.`,
        "Sprich das Wort leise und achte dann auf die Schreibweise, besonders auf stumme Buchstaben und doppelte Vokale.",
      ),
      erklaerung: `„${v.de}“ heißt auf Englisch „${v.en}“.`,
    }), "en", loesungen, { reiz: { art: "text", text: reiz, sprache: stufe === 3 ? "en" : "de" }, falsch: falscheWoerter(loesungen, wortFehler(v, v.en)) });
  },
});

export const EINTRAEGE_4: readonly Katalogeintrag[] = [paare, verbKoerbe, waehlen, schreiben];

export const TAGS_4: Readonly<Record<string, string>> = {
  "wort-passt-nicht": "Wort passt nicht zum Satz",
  "deutsches-wort": "Deutsches Wort statt Englisch",
  "mehrzahl-statt-einzahl": "Mehrzahl statt Einzahl",
  "zwei-woerter": "Getrenntschreibung",
};
