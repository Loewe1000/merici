/**
 * Eigene Sätze für de6-1-1. Jedes Wort trägt nach „|“ seine Wortart:
 * n Nomen, v Verb, a Adjektiv, ar Artikel, pp Personalpronomen, po Possessivpronomen, pr Präposition, k Konjunktion, av Adverb.
 * Zusatzmarken für Wörter, nach denen nie gefragt wird: xa Adjektiv als Umstandsangabe, xv Verschmelzung (im, zum),
 * xz abgetrennter Verbteil, xe unpersönliches „es“, xx Partikel (nicht), xd anderes Begleit- oder Fürwort, xn Eigenname oder Zahl.
 */
export type Art = "n" | "v" | "a" | "ar" | "pp" | "po" | "pr" | "k" | "av" | "rel" | "dem";

export interface Token {
  wort: string;
  vor: string;
  nach: string;
  /** null: nach diesem Wort wird nicht gefragt */
  art: Art | null;
  sperre: string | null;
}

const ARTEN = new Set(["n", "v", "a", "ar", "pp", "po", "pr", "k", "av"]);

function lies(zeile: string): Token[] {
  return zeile.split(" ").map((stueck) => {
    const m = /^(„?)([^|]+)\|([a-z]+)([.,!?“]*)$/u.exec(stueck);
    if (!m) throw new Error(`de6-1-1: unlesbar „${stueck}“`);
    const [, vor, w, marke, nach] = m;
    return { wort: w, vor, nach, art: ARTEN.has(marke) ? (marke as Art) : null, sperre: marke.startsWith("x") ? marke : null };
  });
}

export const SAETZE: readonly (readonly Token[])[] = [
  "Der|ar Hund|n bellt|v laut|xa.",
  "Die|ar kleine|a Katze|n schläft|v.",
  "Sie|pp spielt|v gern|av Fußball|n.",
  "Das|ar Buch|n liegt|v auf|pr dem|ar Tisch|n.",
  "Heute|av scheint|v die|ar Sonne|n.",
  "Mein|po Bruder|n baut|v ein|ar Baumhaus|n.",
  "Wir|pp warten|v vor|pr der|ar Schule|n.",
  "Ein|ar bunter|a Vogel|n singt|v.",
  "Dein|po Rucksack|n ist|v schwer|a.",
  "Er|pp liest|v oft|av Krimis|n.",
  "Unsere|po Lehrerin|n lacht|v.",
  "Die|ar Kinder|n rennen|v durch|pr den|ar Garten|n.",
  "Ich|pp trinke|v heißen|a Kakao|n.",
  "Ihr|pp lauft|v sehr|av schnell|xa.",
  "Das|ar Fahrrad|n steht|v dort|av.",
  "Sein|po Vater|n kocht|v eine|ar Suppe|n.",
  "Der|ar Himmel|n ist|v heute|av grau|a.",
  "Die|ar Ente|n schwimmt|v unter|pr der|ar Brücke|n.",
  "Du|pp hast|v einen|ar neuen|a Helm|n.",
  "Nina|xn und|k Paul|xn malen|v.",
  "Er|pp ist|v klein|a, aber|k stark|a.",
  "Wir|pp bleiben|v hier|av.",
  "Ihre|po Schwester|n spielt|v Flöte|n.",
  "Der|ar Zug|n kommt|v bald|av.",
  "Mit|pr dem|ar Roller|n fährt|v er|pp.",
  "Eine|ar alte|a Frau|n füttert|v die|ar Tauben|n.",
  "Unser|po Hamster|n frisst|v gern|av Körner|n.",
  "Ohne|pr Jacke|n frierst|v du|pp.",
  "Der|ar Ball|n rollt|v hinter|pr das|ar Tor|n.",
  "Sie|pp hilft|v ihrem|po Nachbarn|n.",
  "Die|ar müden|a Wanderer|n rasten|v.",
  "Morgen|av backen|v wir|pp Waffeln|n.",
  "Er|pp sucht|v seine|po Mütze|n.",
  "Ein|ar Igel|n läuft|v über|pr den|ar Rasen|n.",
  "Deine|po Zeichnung|n ist|v wunderschön|a.",
  "Manchmal|av träume|v ich|pp.",
  "Das|ar Wasser|n ist|v kalt|a.",
  "Wir|pp essen|v Äpfel|n und|k Birnen|n.",
  "Die|ar Lampe|n hängt|v über|pr dem|ar Sofa|n.",
  "Ich|pp komme|v, wenn|k du|pp rufst|v.",
  "Draußen|av tobt|v ein|ar wilder|a Sturm|n.",
  "Meine|po Oma|n strickt|v warme|a Socken|n.",
  "Der|ar Clown|n stolpert|v und|k alle|xd lachen|v.",
  "Tarek|xn liest|v, weil|k er|pp neugierig|a ist|v.",
  "Im|xv Zimmer|n riecht|v es|xe nach|pr frischem|a Brot|n.",
  "Er|pp steht|v früh|xa auf|xz.",
  "Leider|av regnet|v es|xe am|xv Sonntag|n.",
  "Der|ar freche|a Affe|n klaut|v mir|pp die|ar Banane|n.",
  "Unsere|po Klasse|n fährt|v bald|av an|pr die|ar Nordsee|n.",
  "Die|ar Maus|n versteckt|v sich|xd unter|pr dem|ar alten|a Schrank|n.",
  "Mein|po kleiner|a Cousin|n spielt|v oft|av mit|pr Murmeln|n.",
  "Nach|pr dem|ar Essen|n gehen|v wir|pp in|pr den|ar Park|n.",
  "Ich|pp möchte|v schlafen|v, aber|k der|ar Wecker|n klingelt|v.",
  "Deine|po Freunde|n warten|v schon|xx draußen|av vor|pr der|ar Tür|n.",
  "Der|ar Gärtner|n pflanzt|v gelbe|a Blumen|n neben|pr den|ar Weg|n.",
  "Sie|pp nimmt|v den|ar Schirm|n, weil|k dunkle|a Wolken|n aufziehen|v.",
  "Heute|av zeigt|v uns|pp Herr|n Kaya|xn ein|ar spannendes|a Experiment|n.",
  "Die|ar Fledermaus|n jagt|v nachts|av nach|pr kleinen|a Insekten|n.",
  "Er|pp packt|v seine|po Sachen|n und|k läuft|v zur|xv Haltestelle|n.",
  "Wir|pp dürfen|v heute|av länger|xa aufbleiben|v, weil|k Ferien|n sind|v.",
  "Am|xv Abend|n erzählt|v meine|po Tante|n eine|ar gruselige|a Geschichte|n.",
  "Der|ar Frosch|n sitzt|v reglos|xa auf|pr einem|ar großen|a Blatt|n.",
  "Ihr|po Zelt|n steht|v hinter|pr der|ar Scheune|n und|k wackelt|v.",
  "Wenn|k es|xe schneit|v, bauen|v wir|pp dort|av einen|ar Schneemann|n.",
  "Du|pp kannst|v mein|po Lineal|n nehmen|v, aber|k bring|v es|pp zurück|xz.",
  "Die|ar neugierige|a Ziege|n knabbert|v sofort|av an|pr unserer|po Karte|n.",
  "Ohne|pr seine|po Brille|n erkennt|v Opa|n die|ar kleinen|a Zahlen|n nicht|xx.",
  "Mia|xn übt|v täglich|xa, denn|k sie|pp will|v das|ar Turnier|n gewinnen|v.",
  "Unter|pr deinem|po Bett|n liegt|v eine|ar staubige|a Kiste|n.",
  "Gestern|av fand|v ich|pp einen|ar glatten|a Stein|n am|xv Ufer|n.",
  "Der|ar Bus|n hält|v immer|av direkt|xa vor|pr unserem|po Haus|n.",
  "Ein|ar Eichhörnchen|n vergräbt|v seine|po Nüsse|n im|xv Herbst|n.",
  "Wir|pp kochen|v Nudeln|n oder|k wir|pp bestellen|v eine|ar Pizza|n.",
  "Obwohl|k er|pp müde|a ist|v, liest|v er|pp noch|xx.",
  "Sie|pp schenkt|v ihrer|po Mutter|n einen|ar Strauß|n aus|pr bunten|a Tulpen|n.",
  "Heute|av kocht|v mein|po Onkel|n eine|ar scharfe|a Suppe|n und|k singt|v.",
  "Oft|av spielt|v unsere|po Katze|n mit|pr einem|ar kleinen|a Korken|n.",
  "Nach|pr der|ar Pause|n gehen|v wir|pp wieder|av in|pr die|ar Halle|n.",
  "Gestern|av blieb|v ihr|po Roller|n stehen|v, weil|k ein|ar Rad|n locker|a war|v.",
  "Dort|av wartet|v dein|po Freund|n unter|pr einem|ar bunten|a Schirm|n.",
  "Bald|av besuchen|v wir|pp meine|po Tante|n, denn|k sie|pp ist|v krank|a.",
  "Unser|po Nachbar|n streicht|v heute|av seinen|po alten|a Zaun|n.",
  "Die|ar Möwen|n kreisen|v immer|av über|pr dem|ar kleinen|a Hafen|n.",
  "Ich|pp suche|v überall|av meinen|po Schlüssel|n, aber|k die|ar Kiste|n ist|v leer|a.",
  "Morgens|av trinkt|v ihre|po Mutter|n einen|ar starken|a Tee|n mit|pr Honig|n.",
  "Wir|pp dürfen|v draußen|av zelten|v, wenn|k das|ar Wetter|n schön|a bleibt|v.",
  "Sofort|av springt|v der|ar junge|a Hund|n nach|pr deinem|po Ball|n.",
  "Manchmal|av erzählt|v mein|po Opa|n von|pr einer|ar langen|a Reise|n.",
  "Am|xv Nachmittag|n basteln|v wir|pp dort|av Laternen|n oder|k malen|v bunte|a Bilder|n.",
].map(lies);

export interface GleicheForm {
  satz: string;
  wort: string;
  art: Art;
  wahl: readonly Art[];
}

const g = (satz: string, art: Art, wahl: readonly Art[]): GleicheForm => {
  const m = /\*\*([^*]+)\*\*/.exec(satz);
  if (!m) throw new Error("de6-1-1: Satz ohne Markierung");
  return { satz, wort: m[1], art, wahl };
};

const INHALT: readonly Art[] = ["n", "v", "a", "av"];
const PRONOMEN: readonly Art[] = ["pp", "po", "ar", "pr"];
const DAS: readonly Art[] = ["ar", "rel", "dem", "k"];

export const GLEICHE_FORM: readonly GleicheForm[] = [
  g("Sein lautes **Lachen** hört man überall.", "n", INHALT),
  g("Wir **lachen** über den Clown.", "v", INHALT),
  g("Beim **Schwimmen** trägt er eine Brille.", "n", INHALT),
  g("Die Enten **schwimmen** im Teich.", "v", INHALT),
  g("Das frühe **Aufstehen** fällt mir schwer.", "n", INHALT),
  g("Am Himmel leuchtet ein tiefes **Blau**.", "n", INHALT),
  g("Der **blaue** Ballon fliegt davon.", "a", INHALT),
  g("Heute gibt es etwas **Neues** zu sehen.", "n", INHALT),
  g("Das **neue** Regal wackelt.", "a", INHALT),
  g("Der **Morgen** war neblig.", "n", INHALT),
  g("Wir sehen uns **morgen** im Park.", "av", INHALT),
  g("Am **Abend** wird es kühl.", "n", INHALT),
  g("Er trainiert **abends** im Verein.", "av", INHALT),
  g("Die **Fliegen** summen am Fenster.", "n", INHALT),
  g("Störche **fliegen** nach Süden.", "v", INHALT),
  g("Das **Essen** duftet herrlich.", "n", INHALT),
  g("Sie **essen** draußen auf der Wiese.", "v", INHALT),
  g("Im Zoo schläft der **Alte** unter den Löwen.", "n", INHALT),
  g("Der **alte** Löwe gähnt.", "a", INHALT),
  g("Die **reifen** Kirschen schmecken süß.", "a", INHALT),
  g("Im Sommer **reifen** die Kirschen.", "v", INHALT),
  g("Ich helfe **ihr** beim Tragen.", "pp", PRONOMEN),
  g("**Ihr** Fahrrad steht im Keller.", "po", PRONOMEN),
  g("**Ihr** kommt wieder zu spät.", "pp", PRONOMEN),
  g("Lukas sucht **ihr** Heft.", "po", PRONOMEN),
  g("Kommt **sein** Onkel auch?", "po", PRONOMEN),
  g("**Ein** Hase hoppelt über das Feld.", "ar", PRONOMEN),
  g("Der Affe turnt **ohne** Pause.", "pr", PRONOMEN),
  g("Gib **mir** den Pinsel.", "pp", PRONOMEN),
  g("Gib mir **meinen** Pinsel.", "po", PRONOMEN),
  g("**Das** Pferd wiehert.", "ar", DAS),
  g("Das Pferd, **das** dort wiehert, ist jung.", "rel", DAS),
  g("**Das** gefällt mir überhaupt nicht.", "dem", DAS),
  g("Ich hoffe, **dass** du kommst.", "k", DAS),
  g("Er holt **das** Seil.", "ar", DAS),
  g("Das Seil, **das** er holt, ist lang.", "rel", DAS),
  g("**Das** habe ich selbst gesehen.", "dem", DAS),
  g("Ein Kind, **das** gern liest, langweilt sich selten.", "rel", DAS),
];

/** Wörter für die Sortierkörbe: einzeln (nur eine Wortart möglich) und in Wortgruppen (gesuchtes Wort in Großbuchstaben) */
export const WOERTER: Readonly<Record<"einzeln" | "kontext", Readonly<Record<string, readonly string[]>>>> = {
  einzeln: {
    Nomen: ["Haus", "Freude", "Fenster", "Wolke", "Mut", "Teller", "Ferien", "Insel", "Drache", "Kissen", "Durst", "Teppich"],
    Verb: ["klettert", "hüpfst", "flüstert", "baust", "niest", "schimpft", "gewinnt", "bastelt", "schläft", "rennst", "zeichnet", "kichert"],
    Adjektiv: ["winzig", "mutig", "klebrig", "eckig", "fröhlich", "trocken", "steil", "neugierig", "flauschig", "salzig", "höflich", "rostig"],
    Pronomen: ["ich", "du", "wir", "euch", "uns", "mich", "dich", "mein", "dein", "unser", "ihnen", "euer"],
    "Präposition": ["mit", "bei", "unter", "zwischen", "ohne", "für", "gegen", "neben", "hinter", "von", "trotz", "wegen"],
    Konjunktion: ["und", "oder", "weil", "dass", "obwohl", "sondern", "wenn", "sowie", "sobald", "falls", "nachdem", "ehe"],
    Adverb: ["heute", "oft", "gern", "dort", "immer", "sofort", "vielleicht", "gestern", "niemals", "überall", "bald", "draußen"],
  },
  kontext: {
    Nomen: ["das LACHEN", "beim TANZEN", "das helle GRÜN", "etwas SCHÖNES", "am MORGEN", "ein leises SUMMEN", "nichts BÖSES", "das WARTEN", "zum SPIELEN", "im DUNKELN", "die ALTEN", "viel GUTES"],
    Verb: ["wir LACHEN", "sie TANZEN", "die Wiesen GRÜNEN", "die Bienen SUMMEN", "alle WARTEN", "sie SPIELEN", "Kinder LESEN gern", "die Vögel FLIEGEN", "wir ESSEN jetzt", "sie LEBEN hier", "die Hände ZITTERN", "wir TRÄUMEN oft"],
    Adjektiv: ["das GRÜNE Gras", "ein SCHÖNES Bild", "der BÖSE Wolf", "die DUNKLE Höhle", "ein GUTES Buch", "der ALTE Baum", "ein LEISES Geräusch", "die LUSTIGE Gruppe", "eine RUNDE Scheibe", "die HELLE Lampe", "ein MORGENDLICHER Lauf", "ein SPITZER Stein"],
  },
};
