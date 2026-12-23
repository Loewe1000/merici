// en6-1-1 Regelmäßige Verben im simple past
import { auswahl, drei, koerbe, wort, type OptionEntwurf } from "@app/src/content/sprache/bau";
import type { AufgabeC, AufgabeS, AufgabeW } from "@app/src/content/sprache/aufgaben";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falscheWoerter, fehler, fett, type Fehler } from "./en6-1-hilfen";
import { REGELVERBEN, regelverb, type Regel, type Regelverb } from "./en6-1-verben";

const ORT = "en6-1-1";

const KORB: Record<Regel, string> = { ed: "nur ed anhängen", d: "nur d anhängen", doppelt: "Mitlaut verdoppeln", ied: "y wird zu i", "vokal-y": "nur ed anhängen" };

const REGELTEXT: Record<Regel, string> = {
  ed: "Die meisten Verben bekommen im simple past einfach -ed.",
  d: "Endet das Verb schon auf -e, kommt nur -d dazu.",
  doppelt: "Steht vor dem letzten Mitlaut genau ein Vokalbuchstabe (kurz und betont), wird der Mitlaut verdoppelt, dann kommt -ed. w, x und y werden nie verdoppelt.",
  ied: "Steht vor dem y ein Mitlaut, wird aus y ein i, dann kommt -ed.",
  "vokal-y": "Steht vor dem y ein Vokal (a, e, i, o, u), bleibt das y und es kommt -ed dazu.",
};

/** Warum bei diesem Verb nichts verdoppelt wird (der erste Satz steht auch allein) */
function ohneVerdopplung(b: string): string {
  const ende = b.slice(-1);
  if ("wxy".includes(ende)) return `Der Buchstabe ${ende} wird nie verdoppelt.`;
  if (["visit", "open", "listen", "answer"].includes(b)) return "Die letzte Silbe ist nicht betont. Dann wird nichts verdoppelt.";
  if (/[^aeiou]{2}$/.test(b)) return "Am Ende stehen schon zwei Mitlaute. Dann wird nichts verdoppelt.";
  if (/[aeiou]{2}[^aeiou]$/.test(b)) return "Vor dem letzten Mitlaut stehen zwei Vokalbuchstaben. Dann wird nichts verdoppelt.";
  return "Hier wird kein Buchstabe verdoppelt. Schau auf das Ende der Grundform.";
}

/** Fehler, die zu einem Verb passen, als (falsche Form, Rückmeldung) */
function schreibfehler(v: Regelverb): [string, Fehler][] {
  const b = v.base;
  const out: [string, Fehler][] = [];
  if (v.regel === "doppelt") out.push([`${b}ed`, fehler("verdopplung-fehlt", "Sprich das Verb: Der Vokal ist kurz. Was passiert dann mit dem letzten Mitlaut?")]);
  if (v.regel === "d") out.push([`${b}ed`, fehler("e-doppelt", "Schau auf den letzten Buchstaben des Verbs. Ein e ist schon da.")]);
  if (v.regel === "ied") out.push([`${b}ed`, fehler("y-nicht-ersetzt", "Schau auf den Buchstaben vor dem y. Er ist ein Mitlaut.")]);
  if (v.regel === "vokal-y") out.push([`${b.slice(0, -1)}ied`, fehler("y-nach-vokal", "Schau auf den Buchstaben vor dem y. Er ist ein Vokal.")]);
  if (v.regel === "ed" || v.regel === "vokal-y") out.push([`${b}${b.slice(-1)}ed`, fehler("verdopplung-zu-viel", ohneVerdopplung(b))]);
  if (v.regel !== "d") out.push([`${b}d`, fehler("nur-d", "Ein d allein reicht nur, wenn das Verb schon auf e endet.")]);
  if (v.regel === "d") out.push([`${b.slice(0, -1)}${b.slice(-2, -1)}ed`, fehler("verdopplung-zu-viel", "Hier wird nichts verdoppelt. Schau auf das Ende der Grundform.")]);
  return out;
}

const formFehler = (v: Regelverb): [string, Fehler][] => [
  [v.base, fehler("grundform-statt-past", "Das ist die Grundform. Der Satz spricht über etwas, das vorbei ist.")],
  [v.s, fehler("s-form-statt-past", "Die Form mit s steht für die Gegenwart. Achte auf die Zeitangabe.")],
  [v.ing, fehler("ing-statt-past", "Die ing-Form steht hier nicht allein. Du brauchst die Vergangenheitsform.")],
];

// ---------------------------------------------------------------- Sätze: Verb|Satz mit ___
interface Satz { verb: Regelverb; satz: string }
const saetze = (text: string): Satz[] => text.trim().split("\n").map((z) => {
  const [base, satz] = z.split("|");
  return { verb: regelverb(base), satz };
});

const EINFACH = saetze(`
walk|We ___ to school yesterday.
watch|Yesterday evening Omar ___ a film about whales.
help|Lina ___ her dad in the garden last Saturday.
visit|I ___ my aunt two weeks ago.
open|Grandpa ___ the window an hour ago.
listen|Last night we ___ to an audio book.
clean|Jonas ___ his bike on Sunday afternoon.
cook|Mum and I ___ soup yesterday.
look|The cat ___ at the fish for ages yesterday.
ask|Sara ___ a clever question in class yesterday.
start|The concert ___ late last Friday.
want|When he was five, Ben ___ a pet dragon.
paint|We ___ our fence last weekend.
jump|The frog ___ into the pond a minute ago.
climb|Aylin ___ a tall tree last summer.
call|My cousin ___ me last night.
work|Dad ___ in the city last year.
talk|The two girls ___ about their holiday yesterday.
wash|I ___ the car with Mum on Saturday morning last week.
finish|Kemal ___ his homework an hour ago.
laugh|Everybody ___ at the clown yesterday.
camp|Last July we ___ near a lake.
pack|Emma ___ her bag last night.
like|Noah ___ the pancakes at breakfast yesterday.
dance|We ___ in the kitchen last night.
move|Our neighbours ___ to a new flat last month.
live|My gran ___ by the sea ten years ago.
use|Pia ___ my pens yesterday.
arrive|The train ___ ten minutes ago.
close|The shop ___ early last Monday.
bake|Yusuf ___ a lemon cake on Sunday last week.
smile|The baby ___ at me a moment ago.
save|The goalkeeper ___ three shots last Saturday.
share|Mila ___ her snacks with us yesterday.
invite|Tom ___ six friends to his party last week.
phone|Mrs Okafor ___ the vet yesterday.
skate|We ___ on the frozen pond last winter.
`);

const SCHWER = saetze(`
stop|The bus ___ in front of our house a minute ago.
plan|Last week we ___ a picnic.
drop|I ___ my ice cream on the floor yesterday.
hug|Grandma ___ me at the station last Friday.
shop|Mum and Dad ___ at the market on Saturday last week.
chat|We ___ for an hour last night.
clap|The audience ___ loudly after the show yesterday.
skip|The children ___ across the yard last week.
jog|Uncle Ali ___ in the park yesterday morning.
nod|Our teacher ___ and smiled a moment ago.
grab|The monkey ___ my banana at the zoo last summer.
tap|Someone ___ me on the shoulder two minutes ago.
hop|A rabbit ___ through our garden last night.
trip|Finn ___ over a stone yesterday.
drag|We ___ the heavy box upstairs an hour ago.
slip|I ___ on the wet grass last Sunday.
pat|Lea ___ the dog gently yesterday.
wag|The puppy ___ its tail when we came home last night.
try|Amir ___ Japanese food last month.
tidy|I ___ my desk yesterday.
study|Zoe ___ for the test last night.
carry|Dad ___ the tent to the car an hour ago.
cry|The little boy ___ when his balloon flew away yesterday.
hurry|We ___ to catch the bus yesterday morning.
copy|Luca ___ the address into his notebook a minute ago.
worry|Mum ___ about us last night.
dry|I ___ my hair a few minutes ago.
fry|Grandpa ___ some eggs for breakfast yesterday.
empty|Nele ___ her piggy bank last week.
reply|Jan ___ to my message two days ago.
play|We ___ cards at the campsite last August.
play|Deniz ___ the drums at the school party last Friday.
stay|We ___ at a farm last spring.
stay|Ida ___ in bed all day yesterday.
enjoy|They ___ the boat trip last Sunday.
enjoy|I ___ that book a lot last year.
spray|The elephant ___ us with water last summer.
obey|The clever dog ___ every word yesterday.
annoy|My little sister ___ me all afternoon yesterday.
`);

// ---------------------------------------------------------------- Sätze: Gewohnheit, dann „gestern auch“
export interface Auch { verb: Regelverb; vorher: string; satz: string }
export const AUCH: readonly Auch[] = `
tidy|Lena usually tidies her room on Fridays.|Last Friday she ___ it, too.
stop|The tram always stops at the bakery.|Yesterday it ___ there, too.
carry|Ben often carries the shopping.|Yesterday he ___ it, too.
try|Mia often tries new food.|Last night she ___ some, too.
study|Tarek studies after lunch.|Yesterday he ___ after lunch, too.
play|Nora plays volleyball on Mondays.|Last Monday she ___, too.
stay|Grandpa often stays for dinner.|Yesterday he ___ for dinner, too.
enjoy|Paul always enjoys the fair.|Last year he ___ it, too.
shop|Mrs Kim shops at the market on Saturdays.|Last Saturday she ___ there, too.
plan|Dad plans our trips.|Last spring he ___ our trip, too.
chat|Ella chats with her cousin on Sundays.|Last Sunday she ___ with her, too.
hug|Grandma always hugs us.|Yesterday she ___ us, too.
cry|The baby cries at night.|Last night it ___, too.
hurry|Max usually hurries home.|Yesterday he ___ home, too.
copy|Our parrot copies every sound.|Yesterday it ___ every sound, too.
dry|Tom dries the dishes after dinner.|Last night he ___ them, too.
watch|Sami watches the news with Grandma.|Yesterday he ___ it with her, too.
dance|Lou dances at every party.|At the last party she ___, too.
like|Jule likes the pancakes at the hostel.|Last time she ___ them, too.
close|The library closes early on Fridays.|Last Friday it ___ early, too.
move|The snail moves very slowly.|Yesterday it ___ very slowly, too.
clap|The crowd always claps for our team.|Last week they ___ for us, too.
jog|Aunt Rosa jogs before breakfast.|Yesterday she ___ before breakfast, too.
drop|Tim often drops his keys.|Yesterday he ___ them, too.
bake|Uncle Jo bakes bread on Sundays.|Last Sunday he ___ some, too.
help|Amara helps in the school garden.|Last week she ___ there, too.
visit|We visit the castle every summer.|Last summer we ___ it, too.
worry|Mum worries when we are late.|Yesterday she ___, too.
arrive|The post arrives before noon.|Yesterday it ___ before noon, too.
skip|Pepe skips down the stairs.|Yesterday he ___ down them, too.
`.trim().split("\n").map((z) => {
  const [base, vorher, satz] = z.split("|");
  const v = regelverb(base);
  return { verb: v, vorher: fett(vorher, v.s, v.base), satz };
});

// ---------------------------------------------------------------- Zwei Verben in einem Satz
const ZWEI: readonly { a: Regelverb; b: Regelverb; satz: string }[] = `
stop|open|The bus ___ (1) and the driver ___ (2) the doors.
try|like|I ___ (1) the soup and I ___ (2) it.
hurry|arrive|We ___ (1) and ___ (2) just in time.
jog|stop|Dad ___ (1) to the lake and ___ (2) there.
open|drop|Ida ___ (1) her bag and ___ (2) her keys.
cry|hug|The boy ___ (1), so his mum ___ (2) him.
plan|invite|We ___ (1) a party and ___ (2) everyone.
tidy|enjoy|Leo ___ (1) his room and then ___ (2) a film.
stay|chat|The girls ___ (1) after school and ___ (2).
grab|hurry|Sam ___ (1) his coat and ___ (2) outside.
shop|carry|Mum ___ (1) in town and ___ (2) the bags home.
wash|dry|Grandpa ___ (1) the dog and ___ (2) it with a towel.
smile|nod|The coach ___ (1) and ___ (2).
slip|drop|I ___ (1) and ___ (2) the tray.
clap|laugh|The children ___ (1) and ___ (2) at the puppet show.
dance|play|They ___ (1) while the band ___ (2).
visit|enjoy|We ___ (1) a farm and ___ (2) the day.
empty|clean|Noor ___ (1) the box and ___ (2) it.
copy|use|Ali ___ (1) the recipe and ___ (2) it that evening.
trip|cry|The toddler ___ (1) and ___ (2).
chat|walk|We ___ (1) as we ___ (2) home.
watch|clap|Grandma ___ (1) our show and ___ (2) at the end.
reply|hope|Kim ___ (1) to the letter and ___ (2) for an answer.
close|hurry|Jo ___ (1) the window and ___ (2) to bed.
hop|stop|The bird ___ (1) along the path and then ___ (2).
pack|phone|Eva ___ (1) her case and ___ (2) a taxi.
pat|wag|I ___ (1) the dog and it ___ (2) its tail.
worry|call|Mum ___ (1), so she ___ (2) us.
`.trim().split("\n").map((z) => {
  const [a, b, satz] = z.split("|");
  return { a: regelverb(a), b: regelverb(b), satz: `Yesterday ${satz.replace(/^(The|We|They) /, (w) => w.toLowerCase())}` };
});

// ---------------------------------------------------------------- Übungen
const sortieren = eintrag({
  id: "en6-regel-sortieren", format: "Z", ort: ORT, titel: "Welche Schreibregel?",
  beschreibung: "Sortiere Verben danach, wie sich ihre Form im simple past bildet.",
  stufen: { 1: "drei Regeln", 2: "vier Regeln", 3: "vier Regeln mit Stolperfallen" },
  baue: (rng, stufe, kopf) => {
    const von = (regeln: Regel[]) => REGELVERBEN.filter((v) => regeln.includes(v.regel));
    const nimm = (l: readonly Regelverb[], n: number) => rng.auswahl(l, n);
    const einfachEd = von(["ed"]).filter((v) => !["fix", "mix", "snow", "relax"].includes(v.base));
    const fallen = [...von(["vokal-y"]), ...REGELVERBEN.filter((v) => ["open", "visit", "listen", "answer", "rain", "wait", "need", "look", "cook", "fix", "mix", "snow", "relax"].includes(v.base))];
    const verben = stufe === 1
      ? [...nimm(einfachEd, 2), ...nimm(von(["d"]), 2), ...nimm(von(["doppelt"]), 2)]
      : stufe === 2
        ? [...nimm(einfachEd, 2), ...nimm(von(["d"]), 2), ...nimm(von(["doppelt"]), 2), ...nimm(von(["ied"]), 2)]
        : [...nimm(fallen, 3), ...nimm(von(["d"]), 1), ...nimm(von(["doppelt"]), 2), ...nimm(von(["ied"]), 2)];
    const namen = stufe === 1 ? [KORB.ed, KORB.d, KORB.doppelt] : [KORB.ed, KORB.d, KORB.doppelt, KORB.ied];
    return koerbe(
      rng,
      kopf({
        auftrag: "Wie entsteht die Form im simple past? Sortiere die Verben in die Körbe.",
        tipps: drei(
          "Schau dir bei jedem Verb das Ende genau an.",
          "Prüfe der Reihe nach: Endet es auf e? Endet es auf y, und was steht davor?",
          "Verdoppelt wird nur, wenn vor dem letzten Mitlaut genau ein Vokalbuchstabe steht (kurz und betont), aber nie bei w, x oder y.",
        ),
        erklaerung: `Die Formen heißen: ${verben.map((v) => `${v.base} → ${v.past}`).join(", ")}.`,
      }),
      namen,
      verben.map((v) => ({ text: v.base, korb: KORB[v.regel] })),
      {
        sprache: "en",
        hinweiseKorb: Object.fromEntries(namen.map((n) => [n, n === KORB.ed
          ? "Hier liegen Verben, an die ohne Änderung ed kommt. Prüfe das Ende dieses Verbs noch einmal."
          : n === KORB.d
            ? "Nur d bekommen Verben, die schon auf e enden. Prüfe den letzten Buchstaben."
            : n === KORB.doppelt
              ? "Verdoppelt wird nur, wenn vor dem letzten Mitlaut genau ein Vokalbuchstabe steht (kurz und betont). w, x und y werden nie verdoppelt."
              : "Aus y wird nur dann i, wenn am Ende ein y nach einem Mitlaut steht."])),
      },
    );
  },
});

const WAEHLEN_TIPPS = drei(
  "Die Zeitangabe zeigt: Es ist schon vorbei.",
  "Du brauchst die Vergangenheitsform. Prüfe dann die Schreibung.",
  "Achte auf das Ende: e, y oder genau ein Vokalbuchstabe (kurz und betont) vor einem Mitlaut. w und x werden nie verdoppelt.",
);

const waehlen = eintrag({
  id: "en6-regel-waehlen", format: "S", ort: ORT, titel: "Die richtige Form",
  beschreibung: "Wähle die richtig geschriebene Form für die Lücke.",
  stufen: { 1: "ed und d", 2: "Verdopplung und y", 3: "zwei Lücken in einem Satz" },
  baue: (rng, stufe, kopf): AufgabeS => {
    if (stufe === 3) {
      const z = rng.pick(ZWEI);
      const paar = (x: string, y: string) => `${x} … ${y}`;
      // Je Verb eine Fehlform, die Optionen als 2 x 2: Kein Teil kommt häufiger vor als der andere.
      // Gleich oft kürzere und längere Fehlformen, sonst verrät die Länge die Lösung.
      const fehlform = (v: Regelverb) => {
        const alle = [...schreibfehler(v), ...formFehler(v)];
        const lang = rng.next() < 0.6;
        const passend = alle.filter(([form]) => (form.length >= v.past.length) === lang);
        return rng.pick(passend.length ? passend : alle);
      };
      const falschA = fehlform(z.a);
      const falschB = fehlform(z.b);
      const ersterSatz = (t: string) => t.split(/(?<=[.?])\s/)[0];
      const gesamt: OptionEntwurf[] = [
        { text: paar(falschA[0], z.b.past), fehlercode: falschA[1].fehlercode, hinweis: `Schau auf die erste Form. ${ersterSatz(falschA[1].hinweis)}` },
        { text: paar(z.a.past, falschB[0]), fehlercode: falschB[1].fehlercode, hinweis: `Schau auf die zweite Form. ${ersterSatz(falschB[1].hinweis)}` },
        { text: paar(falschA[0], falschB[0]), fehlercode: "beide-formen-falsch", hinweis: "Hier stimmen beide Formen noch nicht. Prüfe jedes Verb einzeln." },
      ];
      return auswahl(rng, kopf({
        auftrag: `Beides ist schon passiert. Welches Paar passt zu (1) ${z.a.base} und (2) ${z.b.base}?`,
        tipps: drei("Beide Lücken brauchen dieselbe Zeit.", "Prüfe jedes Verb einzeln nach seiner Schreibregel.", "Achte bei jedem Verb auf sein Ende: e, y oder genau ein Vokalbuchstabe (kurz und betont) vor einem Mitlaut (nie w oder x)."),
        erklaerung: `${z.a.base} → ${z.a.past}: ${REGELTEXT[z.a.regel]} ${z.b.base} → ${z.b.past}: ${REGELTEXT[z.b.regel]}`,
      }), paar(z.a.past, z.b.past), gesamt, { reiz: { art: "text", text: z.satz, sprache: "en" } });
    }
    const s = rng.pick(stufe === 1 ? EINFACH : SCHWER);
    const v = s.verb;
    const rechtschreib = rng.mischen(falscheWoerter([v.past], schreibfehler(v)));
    const formen = rng.mischen(falscheWoerter([v.past, ...rechtschreib.map((r) => r.eingabe)], formFehler(v)));
    const nRecht = Math.min(2, rechtschreib.length);
    const ablenker = [...rechtschreib.slice(0, nRecht), ...formen.slice(0, 3 - nRecht)];
    return auswahl(rng, kopf({
      auftrag: `Das ist schon vorbei. Welche Form von „${v.base}“ passt in die Lücke?`,
      tipps: WAEHLEN_TIPPS,
      erklaerung: `Richtig ist „${v.past}“. ${REGELTEXT[v.regel]}`,
    }), v.past, ablenker.map((a) => ({ text: a.eingabe, fehlercode: a.fehlercode, hinweis: a.hinweis })), { reiz: { art: "text", text: s.satz, sprache: "en" } });
  },
});

function formFeld(v: Regelverb): Pick<AufgabeW, "loesungen" | "falsch"> {
  return { loesungen: [v.past], falsch: falscheWoerter([v.past], [...formFehler(v), ...schreibfehler(v), [`did ${v.base}`, fehler("did-im-aussagesatz", "In einem normalen Aussagesatz steht kein did. Ändere das Verb selbst.")]]) };
}

const schreiben = eintrag({
  id: "en6-regel-schreiben", format: "W", ort: ORT, titel: "Verben ins simple past",
  beschreibung: "Schreibe das Verb in der Vergangenheit.",
  stufen: { 1: "ed und d", 2: "Verdopplung und y", 3: "aus der Gegenwart ableiten" },
  baue: (rng, stufe, kopf) => {
    if (stufe === 3) {
      const a = rng.pick(AUCH);
      const v = a.verb;
      const f = formFeld(v);
      return wort(kopf({
        auftrag: "So ist es immer, und so war es auch beim letzten Mal. Schreibe das fett gedruckte Verb in der Vergangenheit.",
        tipps: drei("Suche zuerst im ersten Satz das Verb.", "Überlege, wie die Grundform ohne die Gegenwartsendung heißt.", "Bilde dann aus der Grundform die Vergangenheit und prüfe das Ende."),
        erklaerung: `Die Grundform ist „${v.base}“, im simple past „${v.past}“. ${REGELTEXT[v.regel]}`,
      }), "en", f.loesungen, { reiz: { art: "text", text: `${a.vorher}\n${a.satz}`, sprache: "en" }, falsch: f.falsch });
    }
    const s = rng.pick(stufe === 1 ? EINFACH : SCHWER);
    const v = s.verb;
    const f = formFeld(v);
    return wort(kopf({
      auftrag: `Das ist schon vorbei. Schreibe „${v.base}“ im simple past in die Lücke.`,
      tipps: drei("Die Zeitangabe zeigt: Vergangenheit.", "Regelmäßige Verben bekommen eine Endung. Schau auf das Ende der Grundform.", "Prüfe: Endet das Verb auf e oder y? Oder steht genau ein Vokalbuchstabe (kurz und betont) vor dem letzten Mitlaut (nicht w oder x)?"),
      erklaerung: `${v.base} → ${v.past}. ${REGELTEXT[v.regel]}`,
    }), "en", f.loesungen, { reiz: { art: "text", text: s.satz, sprache: "en" }, falsch: f.falsch });
  },
});

const REGELNAMEN: readonly string[] = [KORB.ed, KORB.d, KORB.doppelt, KORB.ied];

const kette = eintrag({
  id: "en6-regel-kette", format: "C", ort: ORT, titel: "Erst die Regel, dann die Form",
  beschreibung: "Finde die Schreibregel und bilde dann die Form.",
  stufen: { 1: "ed und d", 2: "alle Regeln", 3: "mit Grundform finden" },
  baue: (rng, stufe, kopf): AufgabeC => {
    const auch = stufe === 3 ? rng.pick(AUCH) : null;
    const v = auch ? auch.verb : rng.pick(REGELVERBEN.filter((x) => (stufe === 1 ? x.regel === "ed" || x.regel === "d" : true)));
    const teil = <T extends AufgabeS | AufgabeW>(a: T) => {
      const { id: _i, seed: _s, station: _st, kompetenz: _k, ...rest } = a;
      return rest;
    };
    const richtig = KORB[v.regel];
    const regelSchritt = auswahl(rng, {
      ...kopf({
        auftrag: `${auch ? "Welche Schreibregel gilt für dieses Verb?" : `Welche Schreibregel gilt für „${v.base}“?`}`,
        tipps: drei("Schau auf das Ende der Grundform.", "Prüfe auf e am Ende und auf y am Ende.", "Steht vor dem letzten Mitlaut genau ein Vokalbuchstabe, kurz und betont? w und x zählen dabei nicht."),
        erklaerung: REGELTEXT[v.regel],
      }), titel: "Regel finden",
    }, richtig, REGELNAMEN.filter((n) => n !== richtig).map((n) => ({
      text: n,
      fehlercode: "regel-verkannt",
      hinweis: n === KORB.d ? "Endet die Grundform wirklich auf e?" : n === KORB.ied ? "Am Ende müsste ein y nach einem Mitlaut stehen. Prüfe das." : n === KORB.doppelt ? "Zähle die Vokalbuchstaben vor dem letzten Mitlaut und höre, ob der Vokal kurz ist. w, x und y werden nie verdoppelt." : "Einfach ed anhängen passt hier nicht. Schau auf die letzten Buchstaben der Grundform.",
    })));
    const f = formFeld(v);
    const formSchritt = wort({
      ...kopf({
        auftrag: "Schreibe jetzt die Form im simple past.",
        tipps: drei("Nutze die Regel aus dem Schritt davor.", "Schreibe zuerst die Grundform hin und ändere nur das Ende.", "Lies dein Wort am Schluss Buchstabe für Buchstabe."),
        erklaerung: `${v.base} → ${v.past}.`,
      }), titel: "Form bilden",
    }, "en", f.loesungen, { falsch: f.falsch });
    const schritte: AufgabeC["schritte"][number][] = [];
    if (auch) {
      const b = v.base;
      const y = v.regel === "ied" || v.regel === "vokal-y";
      const roh: [string, Fehler][] = [
        [v.s, fehler("s-nicht-entfernt", "Das ist noch die Form für he, she, it. Die Grundform hat diese Endung nicht.")],
        [v.s.slice(0, -1), fehler("grundform-verkuerzt-falsch", "Du hast nur einen Buchstaben entfernt. Gibt es das Wort so?")],
        y
          ? [`${b.slice(0, -1)}i`, fehler("grundform-mit-i", "Am Ende der Grundform steht hier kein i. Denk an die Regel mit y.")]
          : v.regel === "d"
            ? [b.slice(0, -1), fehler("grundform-verkuerzt-falsch", "Du hast zu viel entfernt. Gibt es das Wort so?")]
            : [`${b}${b.slice(-1)}`, fehler("grundform-verdoppelt", "In der Grundform wird hier nichts verdoppelt.")],
        [v.ing, fehler("ing-statt-grundform", "Das ist die ing-Form. Gesucht ist das Verb ohne Endung.")],
      ];
      const ablenker = rng.auswahl(falscheWoerter([b], roh), 3);
      schritte.push(teil(auswahl(rng, {
        ...kopf({
          auftrag: "Wie heißt die Grundform des Verbs im ersten Satz?",
          tipps: drei("Suche das Wort, das sagt, was jemand tut.", "Nimm die Endung für he, she, it weg.", "Manchmal hat sich vor der Endung ein Buchstabe geändert. Mach das rückgängig."),
          erklaerung: `Die Grundform ist „${b}“.`,
        }), titel: "Grundform finden",
      }, b, ablenker.map((a) => ({ text: a.eingabe, fehlercode: a.fehlercode, hinweis: a.hinweis })))));
    }
    schritte.push(teil(regelSchritt), teil(formSchritt));
    return {
      ...kopf({
        auftrag: auch ? "Gestern war es genauso. Bilde Schritt für Schritt die Vergangenheit des fett gedruckten Verbs." : `Wie heißt „${v.base}“ im simple past? Geh in zwei Schritten vor.`,
        tipps: drei("Geh Schritt für Schritt vor.", "Zuerst das Wortende ansehen, dann die Regel wählen.", "Bilde die Form erst, wenn du die Regel kennst."),
        erklaerung: `${v.base} → ${v.past}. ${REGELTEXT[v.regel]}`,
      }),
      format: "C",
      ...(auch ? { reiz: { art: "text" as const, text: `${auch.vorher}\n${auch.satz}`, sprache: "en" as const } } : {}),
      inhalt: `${v.base}-${stufe}`,
      schritte,
    };
  },
});

export const EINTRAEGE_1: readonly Katalogeintrag[] = [sortieren, waehlen, schreiben, kette];

export const TAGS_1: Readonly<Record<string, string>> = {
  "verdopplung-fehlt": "Verdopplung vergessen",
  "verdopplung-zu-viel": "Unnötig verdoppelt",
  "e-doppelt": "Stummes e nicht beachtet",
  "y-nicht-ersetzt": "y nicht zu i geändert",
  "y-nach-vokal": "y nach Vokal geändert",
  "nur-d": "Nur d angehängt",
  "grundform-statt-past": "Grundform statt Vergangenheit",
  "s-form-statt-past": "Gegenwart mit s",
  "ing-statt-past": "ing-Form statt Vergangenheit",
  "did-im-aussagesatz": "did im Aussagesatz",
  "zweites-verb-grundform": "Zweites Verb in Grundform",
  "zweites-verb-gegenwart": "Zweites Verb in Gegenwart",
  "erstes-verb-gegenwart": "Erstes Verb in Gegenwart",
  "beide-formen-falsch": "Beide Verbformen falsch",
  "regel-verkannt": "Schreibregel verwechselt",
  "s-nicht-entfernt": "Endung s nicht entfernt",
  "grundform-verkuerzt-falsch": "Grundform falsch gekürzt",
  "grundform-verdoppelt": "Grundform verdoppelt",
  "grundform-mit-i": "Grundform mit i statt y",
  "ing-statt-grundform": "ing-Form statt Grundform",
};
