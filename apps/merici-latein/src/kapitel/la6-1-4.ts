// la6-1-4 Wortschatz: Familie und Alltag (eigene, allgemeine Grundwörter)
import { auswahl, drei, koerbe, wort, zuordnen } from "@app/src/content/sprache/bau";
import type { Katalogeintrag } from "@app/src/content/sprache/katalog";
import { eintrag, falsch, fehleingaben, gross, option } from "./la6-1-basis";

const ORT = "la6-1-4";

export const TAGS_4: Readonly<Record<string, string>> = {
  "wort-verwechselt": "Vokabel verwechselt",
  "aehnliche-woerter": "Ähnliche Wörter verwechselt",
  "bedeutung-nah": "Nahe Bedeutung verwechselt",
  "geschlecht-verwechselt": "Männliche und weibliche Form",
  "falsche-gruppe": "Wortgruppe falsch",
};

type Gruppe = "Familie" | "Haus" | "Essen" | "Schule" | "Tiere" | "Unterwegs";
interface Vokabel { la: string; de: string; g: Gruppe; auch?: readonly string[] }

const v = (g: Gruppe, liste: string): Vokabel[] => liste.split(";").map((eintragText) => {
  const [la, de, ...auch] = eintragText.split("|").map((s) => s.trim());
  return { la, de, g, ...(auch.length ? { auch } : {}) };
});

const VOKABELN: readonly Vokabel[] = [
  ...v("Familie", "pater|der Vater; mater|die Mutter; frater|der Bruder; soror|die Schwester; filius|der Sohn; filia|die Tochter; avus|der Großvater; avia|die Großmutter; maritus|der Ehemann|coniunx|vir; uxor|die Ehefrau|coniunx; infans|das Kleinkind; liberi|die Kinder; parentes|die Eltern; familia|die Familie; nepos|der Enkel; neptis|die Enkelin"),
  ...v("Haus", "ianua|die Tür; porta|das Tor; fenestra|das Fenster; tectum|das Dach; atrium|die Eingangshalle; cubiculum|das Schlafzimmer; culina|die Küche; hortus|der Garten; lectus|das Bett; mensa|der Tisch; sella|der Stuhl; lucerna|die Lampe; murus|die Mauer; arca|die Truhe; speculum|der Spiegel; villa|das Landhaus"),
  ...v("Essen", "panis|das Brot; aqua|das Wasser; lac|die Milch; ovum|das Ei; uva|die Weintraube; caseus|der Käse; mel|der Honig; oliva|die Olive; sal|das Salz; poculum|der Becher; cena|die Hauptmahlzeit; cibus|die Speise"),
  ...v("Schule", "schola|die Schule; magister|der Lehrer; magistra|die Lehrerin; discipulus|der Schüler; discipula|die Schülerin; liber|das Buch; tabula|die Tafel; stilus|der Griffel; littera|der Buchstabe"),
  ...v("Tiere", "canis|der Hund; feles|die Katze; equus|das Pferd; asinus|der Esel; lupus|der Wolf; columba|die Taube; piscis|der Fisch"),
  ...v("Unterwegs", "via|die Straße; forum|der Marktplatz; templum|der Tempel; amicus|der Freund; amica|die Freundin; epistula|der Brief; donum|das Geschenk; pecunia|das Geld; pila|der Ball; hora|die Stunde; nox|die Nacht; dies|der Tag; calceus|der Schuh; tunica|die Tunika; toga|die Toga"),
];

const vok = (la: string): Vokabel => VOKABELN.find((x) => x.la === la)!;

/** Genauerer Bereich für die gemischte Gruppe „Unterwegs“, damit der Tipp zum Wort passt */
const BEREICHE: Readonly<Record<string, string>> = {
  via: "Stadt und Wege", forum: "Stadt und Wege", templum: "Stadt und Wege",
  amicus: "Freunde", amica: "Freunde",
  hora: "Zeit", nox: "Zeit", dies: "Zeit",
  calceus: "Kleidung", tunica: "Kleidung", toga: "Kleidung",
  epistula: "Dinge zum Verschicken, Schenken, Bezahlen und Spielen", donum: "Dinge zum Verschicken, Schenken, Bezahlen und Spielen",
  pecunia: "Dinge zum Verschicken, Schenken, Bezahlen und Spielen", pila: "Dinge zum Verschicken, Schenken, Bezahlen und Spielen",
};
const bereich = (x: Vokabel): string => BEREICHE[x.la] ?? (x.g === "Essen" ? "Essen und Trinken" : x.g);

/** Merkhilfen von Latein zu Deutsch; keine nennt die deutsche Bedeutung */
const AEHNLICH_DEUTSCH = "Es klingt fast wie ein deutsches Wort.";
const MERKHILFEN: Readonly<Record<string, string>> = {
  pater: "Es ist mit dem englischen Wort „father“ verwandt.", mater: "Es ist mit dem englischen Wort „mother“ verwandt.",
  frater: "Es ist mit dem englischen Wort „brother“ verwandt.", soror: "Es ist mit dem englischen Wort „sister“ verwandt.",
  filius: "Eine „Filiale“ hat ihren Namen davon: Sie gehört wie ein Kind zum Hauptgeschäft.",
  filia: "Eine „Filiale“ hat ihren Namen davon: Sie gehört wie ein Kind zum Hauptgeschäft.",
  infans: "Auf Englisch heißt es „infant“.", parentes: "Auf Englisch gibt es das Wort „parents“.", familia: AEHNLICH_DEUTSCH,
  maritus: "Denk an das englische Wort „married“.", nepos: "Im Wort „Nepotismus“ steckt es: Vorteile für Verwandte.",
  porta: "Denk an ein großes „Portal“.", fenestra: AEHNLICH_DEUTSCH, atrium: "Große Gebäude haben auch heute ein „Atrium“, einen hellen Innenraum.",
  culina: "Das Wort „kulinarisch“ hat mit gutem Essen zu tun.", mensa: "In der „Mensa“ essen Studierende, gemeint ist aber ein Möbelstück.",
  lucerna: "Darin steckt „lux“, das Licht.", murus: AEHNLICH_DEUTSCH, arca: "Die „Arche“ Noah hat ihren Namen davon.",
  speculum: "Ein deutsches Wort für ein Ding im Badezimmer stammt davon ab.", villa: "Auch im Deutschen gibt es die „Villa“.",
  panis: "Denk an „Paniermehl“.", aqua: "Denk an ein „Aquarium“.", lac: "Denk an „Laktose“.", ovum: "Was „oval“ ist, hat eine ähnliche Form.",
  oliva: AEHNLICH_DEUTSCH, sal: "In einer „Saline“ wird es gewonnen.",
  schola: AEHNLICH_DEUTSCH, magister: "Daher kommt das deutsche Wort „Meister“, hier geht es um die Schule.",
  magistra: "Daher kommt das deutsche Wort „Meister“, hier geht es um die Schule.",
  discipulus: "Es ist mit dem Wort „Disziplin“ verwandt.", discipula: "Es ist mit dem Wort „Disziplin“ verwandt.",
  liber: "Denk an das englische Wort „library“.", tabula: "Denk an eine „Tabelle“.", stilus: "Von diesem Schreibgerät kommt das Wort „Stil“.",
  littera: "Denk an „Literatur“.", canis: "Auf Englisch beschreibt „canine“ dieses Tier.", feles: "Auf Englisch beschreibt „feline“ dieses Tier.",
  equus: "Das englische „equestrian“ hat mit Reiten zu tun.", lupus: "Die Blume „Lupine“ hat ihren Namen davon.", piscis: "Das Sternzeichen heißt auf Englisch „Pisces“.",
  via: "Wer „via“ Hamburg reist, nimmt diese Strecke.", forum: "Ein „Forum“ im Internet ist auch ein Treffpunkt.", templum: AEHNLICH_DEUTSCH,
  amicus: "Auf Französisch heißt es „ami“.", amica: "Auf Französisch heißt es „ami“ mit einem e am Ende.", epistula: "Denk an die „Epistel“ in der Kirche.",
  donum: "Das englische „donate“ ist damit verwandt.", pila: "Eine „Pille“ hat eine ähnliche Form, nur viel kleiner.",
  hora: "Auf Englisch heißt es „hour“.", nox: "Es ist mit dem englischen Wort „night“ verwandt.", dies: "Im englischen Wort „diary“ steckt es.",
  tunica: AEHNLICH_DEUTSCH, toga: AEHNLICH_DEUTSCH,
};
const merkhilfe = (x: Vokabel): string => (MERKHILFEN[x.la] ? `Merkhilfe zu „${x.la}“: ${MERKHILFEN[x.la]}` : `„${x.la}“ gehört zum Bereich ${bereich(x)}.`);

/** Wörter, die leicht verwechselt werden: ähnliches Aussehen, nahe Bedeutung oder männliche und weibliche Form */
const AEHNLICH: readonly (readonly [string, string, "aehnliche-woerter" | "bedeutung-nah" | "geschlecht-verwechselt"])[] = [
  ["avus", "avia", "geschlecht-verwechselt"], ["filius", "filia", "geschlecht-verwechselt"], ["amicus", "amica", "geschlecht-verwechselt"],
  ["magister", "magistra", "geschlecht-verwechselt"], ["discipulus", "discipula", "geschlecht-verwechselt"], ["pater", "mater", "aehnliche-woerter"],
  ["pater", "frater", "aehnliche-woerter"], ["mater", "frater", "aehnliche-woerter"], ["liber", "liberi", "aehnliche-woerter"], ["porta", "ianua", "bedeutung-nah"],
  ["mensa", "sella", "bedeutung-nah"], ["cena", "cibus", "bedeutung-nah"], ["nepos", "neptis", "geschlecht-verwechselt"],
  ["maritus", "uxor", "geschlecht-verwechselt"], ["hora", "nox", "bedeutung-nah"], ["ovum", "uva", "aehnliche-woerter"], ["canis", "panis", "aehnliche-woerter"],
  ["lectus", "lac", "aehnliche-woerter"], ["piscis", "panis", "aehnliche-woerter"],
];
const artVon = (a: string, b: string): string => AEHNLICH.find(([x, y]) => (x === a && y === b) || (x === b && y === a))?.[2] ?? "wort-verwechselt";
const partner = (la: string) => AEHNLICH.filter(([a, b]) => a === la || b === la).map(([a, b]) => vok(a === la ? b : a));

// ------------------------------------------------------------ Zuordnen

const zuordnenWoerter = eintrag(
  "la6-1-wortschatz-zuordnen", "Z", ORT, "Wörter zuordnen", "Ordne lateinische Wörter ihrer deutschen Bedeutung zu.",
  { 1: "Vier Wörter", 2: "Fünf Wörter", 3: "Fünf ähnliche Wörter" },
  (rng, stufe, kopf) => {
    const anzahl = stufe === 1 ? 4 : 5;
    const gewaehlt: Vokabel[] = [];
    const nimm = (x: Vokabel) => { if (gewaehlt.length < anzahl && !gewaehlt.includes(x)) gewaehlt.push(x); };
    if (stufe === 3) for (const [a, b] of rng.auswahl(AEHNLICH, 4)) { if (gewaehlt.length <= anzahl - 2) { nimm(vok(a)); nimm(vok(b)); } }
    for (const x of rng.mischen(VOKABELN)) nimm(x);
    const falsche = gewaehlt.flatMap((a) => gewaehlt.flatMap((b) => {
      if (a === b) return [];
      const code = artVon(a.la, b.la);
      // nur bei -us/-a und magister/magistra verrät das Ende das Geschlecht
      const amEnde = /(us|a|magister)$/.test(a.la) && /(us|a|magister)$/.test(b.la);
      const hinweis = code === "geschlecht-verwechselt"
        ? amEnde ? `Achte bei „${a.la}“ auf das Ende: Ist eine männliche oder eine weibliche Person gemeint?`
          : `Überlege bei „${a.la}“, ob eine männliche oder eine weibliche Person gemeint ist.`
        : code === "bedeutung-nah" ? `„${a.la}“ hat eine verwandte, aber nicht dieselbe Bedeutung wie ein anderes Wort hier. Überlege genau, was gemeint ist.`
        : code === "aehnliche-woerter" ? `„${a.la}“ sieht anderen Wörtern ähnlich. Lies es Buchstabe für Buchstabe.`
          : `Überlege, ob du ein deutsches oder englisches Wort kennst, das zu „${a.la}“ passt.`;
      return [{ links: a.la, rechts: b.de, fehlercode: code, hinweis }];
    }));
    const tipps = drei(
      "Beginne mit den Wörtern, die du sicher kennst.",
      merkhilfe(gewaehlt[0]),
      // männliche und weibliche Form teilen sich die Merkhilfe: dann ein anderes Wort nehmen
      merkhilfe(gewaehlt.find((x, i) => i > 0 && MERKHILFEN[x.la] !== MERKHILFEN[gewaehlt[0].la]) ?? gewaehlt[1]),
    );
    const erklaerung = gewaehlt.map((x) => `${x.la}: ${x.de}`).join(", ") + ".";
    return zuordnen(rng, kopf("Ordne jedem Wort seine Bedeutung zu.", tipps, erklaerung), gewaehlt.map((x) => ({ links: x.la, rechts: x.de })), { sprache: "la", falsch: falsche });
  },
);

// ------------------------------------------------------------ Auswahl

const ODD_GRUPPEN: Readonly<Record<string, readonly string[]>> = {
  Familie: ["pater", "mater", "frater", "soror", "filius", "filia", "avus", "avia"],
  Haus: ["ianua", "fenestra", "tectum", "atrium", "cubiculum", "culina", "lectus"],
  Essen: ["panis", "lac", "ovum", "uva", "caseus", "mel", "oliva"],
  Schule: ["magister", "discipulus", "liber", "tabula", "stilus", "littera"],
  Tiere: ["canis", "feles", "equus", "asinus", "lupus", "columba"],
};
const GRUPPE_SATZ: Readonly<Record<string, string>> = { Familie: "zur Familie", Haus: "zum Haus", Essen: "zum Essen und Trinken", Schule: "zur Schule", Tiere: "zu den Tieren" };

const bedeutung = eintrag(
  "la6-1-wort-bedeutung", "S", ORT, "Wörter erkennen", "Erkenne die Bedeutung von Wörtern und finde das Wort, das nicht passt.",
  { 1: "Latein nach Deutsch", 2: "Deutsch nach Latein", 3: "Welches Wort passt nicht?" },
  (rng, stufe, kopf) => {
    if (stufe === 3) {
      const [haupt, fremd] = rng.auswahl(Object.keys(ODD_GRUPPEN), 2);
      const drei3 = rng.auswahl(ODD_GRUPPEN[haupt], 3);
      let aussen = rng.pick(ODD_GRUPPEN[fremd]);
      // das fremde Wort soll nicht dadurch auffallen, dass es das kürzeste ist
      for (let i = 0; i < 5 && drei3.every((w) => w.length > aussen.length) && rng.next() < 0.7; i++) aussen = rng.pick(ODD_GRUPPEN[fremd]);
      const ablenker = drei3.map((w) => option(w, "falsche-gruppe", `„${w}“ heißt „${vok(w).de}“. Gehört es wirklich nicht zu den anderen?`));
      const tipps = drei(
        "Übersetze zuerst jedes Wort in Gedanken.",
        "Drei Wörter gehören in dieselbe Gruppe, etwa Familie, Haus, Essen, Schule oder Tiere.",
        "Überlege bei jedem Wort, wo du so etwas oder so jemanden antriffst.",
      );
      const erklaerung = `„${aussen}“ (${vok(aussen).de}) passt nicht: Die anderen Wörter gehören ${GRUPPE_SATZ[haupt]}.`;
      return auswahl(rng, kopf("Welches Wort passt nicht zu den anderen?", tipps, erklaerung), aussen, ablenker);
    }
    const x = rng.pick(VOKABELN);
    const aehnlich = partner(x.la);
    const gruppe = rng.mischen(VOKABELN.filter((y) => y.g === x.g && y !== x && !aehnlich.includes(y)));
    const andere = [...rng.mischen(aehnlich), ...gruppe].slice(0, 3);
    const tipps = drei(
      stufe === 1 ? "Schließe zuerst die Bedeutungen aus, für die du ein anderes lateinisches Wort kennst." : "Schließe zuerst die Wörter aus, deren Bedeutung du sicher kennst.",
      `Das gesuchte Wort gehört zum Bereich ${bereich(x)}.`,
      stufe === 1 ? MERKHILFEN[x.la] ? merkhilfe(x) : `Stell dir bei jeder Antwort etwas vor und sprich „${x.la}“ dazu. Was hast du zusammen gelernt?`
        : `Stell dir „${x.de}“ vor und sprich jede Antwort dazu. Welche hast du damit zusammen gelernt?`,
    );
    const erklaerung = `„${x.la}“ heißt „${x.de}“.`;
    if (stufe === 1) {
      return auswahl(rng, kopf("Was bedeutet das Wort?", tipps, erklaerung), x.de,
        andere.map((y) => option(y.de, artVon(x.la, y.la), `„${y.de}“ heißt auf Latein „${y.la}“. Vergleiche die beiden Wörter genau.`)),
        { reiz: { art: "text", text: x.la, sprache: "la" } });
    }
    return auswahl(rng, kopf("Welches lateinische Wort passt?", tipps, erklaerung), x.la,
      andere.map((y) => option(y.la, artVon(x.la, y.la), `„${y.la}“ heißt „${y.de}“. Gesucht ist etwas anderes.`)),
      { reiz: { art: "text", text: x.de, sprache: "de" } });
  },
);

// ------------------------------------------------------------ Sortieren

const sortieren = eintrag(
  "la6-1-wortschatz-sortieren", "Z", ORT, "Wörter sortieren", "Sortiere lateinische Wörter in Wortgruppen.",
  { 1: "Zwei Gruppen", 2: "Drei Gruppen", 3: "Vier Gruppen" },
  (rng, stufe, kopf) => {
    const gruppen = rng.auswahl(Object.keys(ODD_GRUPPEN), stufe + 1);
    const je = stufe === 1 ? 3 : stufe === 2 ? 3 : 2;
    const karten = gruppen.flatMap((g) => rng.auswahl(ODD_GRUPPEN[g], je).map((w) => ({ text: w, korb: g })));
    const frage: Readonly<Record<string, (w: string) => string>> = {
      Familie: (w) => `Ist „${w}“ ein Mensch aus der Verwandtschaft?`,
      Haus: (w) => `Ist „${w}“ ein Teil eines Gebäudes oder ein Möbelstück?`,
      Essen: (w) => `Ist „${w}“ ein Nahrungsmittel oder Getränk und kein lebendes Wesen?`,
      Schule: (w) => `Gehört „${w}“ wirklich in den Unterricht?`,
      Tiere: (w) => `Ist „${w}“ ein Tier?`,
    };
    const falsche = karten.flatMap((k) => gruppen.filter((g) => g !== k.korb).map((g) => ({ text: k.text, korb: g, fehlercode: "falsche-gruppe", hinweis: frage[g](k.text) })));
    const tipps = drei(
      "Übersetze jedes Wort zuerst in Gedanken.",
      `Die Körbe heißen ${gruppen.join(", ")}. Frage bei jedem Wort, wohin es gehört.`,
      "Beginne mit den Wörtern, die du sicher kennst. Die übrigen lassen sich dann leichter einordnen.",
    );
    const erklaerung = karten.map((k) => `${k.text}: ${vok(k.text).de}`).join(", ") + ".";
    return koerbe(rng, kopf("Sortiere die Wörter in die passende Gruppe.", tipps, erklaerung), gruppen, karten, { sprache: "la", falsch: falsche });
  },
);

// ------------------------------------------------------------ Schreiben

/** Umschreibungen: Wer das Wort kennt, muss erst die Person oder Sache finden */
const RAETSEL: readonly (readonly [string, string])[] = [
  ["avus", "der Vater deines Vaters"], ["avia", "die Mutter deiner Mutter"], ["frater", "ein Junge, der dieselben Eltern hat wie du"],
  ["soror", "ein Mädchen, das dieselben Eltern hat wie du"], ["parentes", "Vater und Mutter zusammen"], ["infans", "ein Mensch, der noch nicht sprechen kann"],
  ["uxor", "die Frau, mit der ein Mann verheiratet ist"], ["maritus", "der Mann, mit dem eine Frau verheiratet ist"], ["nepos", "der Sohn deiner Tochter"],
  ["neptis", "die Tochter deines Sohnes"], ["ianua", "Du öffnest sie, um ins Haus zu kommen."], ["fenestra", "Durch sie schaut man aus dem Zimmer nach draußen."],
  ["tectum", "Es liegt oben auf dem Haus und hält den Regen ab."], ["culina", "Hier wird das Essen gekocht."], ["cubiculum", "Das Zimmer, in dem man schläft"],
  ["lectus", "Darauf schläfst du in der Nacht."], ["sella", "Darauf sitzt eine Person am Tisch."], ["mensa", "Daran sitzt man beim Essen."],
  ["lucerna", "Sie macht es im Dunkeln hell."], ["speculum", "Darin siehst du dein eigenes Gesicht."], ["hortus", "Hier wachsen Blumen und Gemüse hinter dem Haus."],
  ["panis", "Der Bäcker backt es."], ["lac", "Weißes Getränk von der Kuh"], ["mel", "Die Bienen machen ihn, und er schmeckt süß."],
  ["ovum", "Das Huhn legt es."], ["aqua", "Du trinkst es, wenn du Durst hast, und darin schwimmst du."], ["uva", "Aus vielen davon entsteht Saft, und sie wachsen an einem Rebstock."],
  ["magister", "Ein Mann, der in der Schule unterrichtet"], ["magistra", "Eine Frau, die in der Schule unterrichtet"], ["discipulus", "Ein Junge, der in der Schule lernt"],
  ["discipula", "Ein Mädchen, das in der Schule lernt"], ["liber", "Darin liest man viele Seiten."], ["littera", "Ein einzelnes Zeichen im Alphabet"],
  ["canis", "Er bellt."], ["feles", "Sie miaut."], ["equus", "Auf ihm kann man reiten, er wiehert."],
  ["lupus", "Ein wildes Tier, das im Rudel heult"], ["asinus", "Ein Lasttier mit langen Ohren"], ["columba", "Ein Vogel, der gurrt"],
  ["piscis", "Er lebt im Wasser und hat Flossen."], ["via", "Darauf gehst du von einem Ort zum anderen."], ["epistula", "Du schreibst ihn und schickst ihn an jemanden."],
  ["nox", "Die dunkle Zeit, in der man schläft"], ["calceus", "Du trägst ihn am Fuß."],
];

const schreiben = eintrag(
  "la6-1-wort-schreiben", "W", ORT, "Wörter schreiben", "Schreibe das lateinische Wort zu einer deutschen Bedeutung.",
  { 1: "Mit erstem Buchstaben als Hilfe", 2: "Ohne Hilfe", 3: "Aus einer Umschreibung erschließen" },
  (rng, stufe, kopf) => {
    const paar = stufe === 3 ? rng.pick(RAETSEL) : undefined;
    const x = paar ? vok(paar[0]) : rng.pick(VOKABELN);
    const loesungen = [x.la, ...(x.auch ?? [])];
    const aehnlich = partner(x.la);
    const fehler = [
      ...aehnlich.map((y) => falsch(y.la, artVon(x.la, y.la), `„${y.la}“ heißt „${y.de}“. Schau genau, welche Person oder Sache gemeint ist.`)),
      ...VOKABELN.filter((y) => y.g === x.g && y !== x && !aehnlich.includes(y) && !loesungen.includes(y.la)).slice(0, 4)
        .map((y) => falsch(y.la, "wort-verwechselt", `„${y.la}“ heißt „${y.de}“. Gesucht ist ein anderes Wort.`)),
    ];
    const tipps = drei(
      paar ? "Überlege zuerst auf Deutsch, welches Wort hier beschrieben wird." : "Stell dir die Person oder Sache vor und sprich das deutsche Wort.",
      `Das gesuchte Wort gehört zum Bereich ${bereich(x)}.`,
      stufe === 1 ? `Das lateinische Wort hat ${x.la.length} Buchstaben.` : `Das lateinische Wort beginnt mit „${x.la[0]}“ und hat ${x.la.length} Buchstaben.`,
    );
    const erklaerung = `„${x.de}“ heißt „${x.la}“.${x.auch ? ` Auch ${x.auch.map((a) => `„${a}“`).join(" oder ")} passt.` : ""}`;
    const auftrag = paar ? "Finde das gesuchte Wort und schreibe es auf Latein."
      : stufe === 1 ? `Schreibe das lateinische Wort. Es beginnt mit „${x.la[0]}“.` : "Schreibe das lateinische Wort.";
    return wort(kopf(auftrag, tipps, erklaerung), "la", loesungen, {
      reiz: { art: "text", text: paar ? gross(paar[1]) : x.de, sprache: "de" },
      falsch: fehleingaben(loesungen, fehler),
      hinweis: "Prüfe Buchstabe für Buchstabe und überlege, was gemeint ist.",
    });
  },
);

export const EINTRAEGE_4: readonly Katalogeintrag[] = [zuordnenWoerter, bedeutung, sortieren, schreiben];
