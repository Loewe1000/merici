/** Eigene Verben und Sätze für de6-1-2 */
export type Zeit = "ps" | "pt" | "pf" | "pq" | "fu";

export interface Verb {
  inf: string;
  ich: string;
  er: string;
  /** Präteritum, 1. und 3. Person Einzahl */
  prt: string;
  part: string;
  aux: "h" | "s";
  /** Ergänzung, die zu jeder Person passt */
  rest: string;
}

const v = (inf: string, ich: string, er: string, prt: string, part: string, aux: "h" | "s", rest: string): Verb => ({ inf, ich, er, prt, part, aux, rest });

export const SCHWACH: readonly Verb[] = [
  v("spielen", "spiele", "spielt", "spielte", "gespielt", "h", "eine Runde Federball"),
  v("malen", "male", "malt", "malte", "gemalt", "h", "ein buntes Bild"),
  v("kaufen", "kaufe", "kauft", "kaufte", "gekauft", "h", "frische Brötchen"),
  v("suchen", "suche", "sucht", "suchte", "gesucht", "h", "den zweiten Handschuh"),
  v("lachen", "lache", "lacht", "lachte", "gelacht", "h", "über den Witz"),
  v("bauen", "baue", "baut", "baute", "gebaut", "h", "eine Höhle"),
  v("öffnen", "öffne", "öffnet", "öffnete", "geöffnet", "h", "das Fenster"),
  v("kochen", "koche", "kocht", "kochte", "gekocht", "h", "eine Gemüsesuppe"),
  v("zeichnen", "zeichne", "zeichnet", "zeichnete", "gezeichnet", "h", "einen Drachen"),
  v("füttern", "füttere", "füttert", "fütterte", "gefüttert", "h", "die Enten"),
  v("sammeln", "sammle", "sammelt", "sammelte", "gesammelt", "h", "bunte Steine"),
  v("arbeiten", "arbeite", "arbeitet", "arbeitete", "gearbeitet", "h", "im Garten"),
  v("üben", "übe", "übt", "übte", "geübt", "h", "ein schweres Lied"),
  v("basteln", "bastle", "bastelt", "bastelte", "gebastelt", "h", "eine Laterne"),
  v("pflücken", "pflücke", "pflückt", "pflückte", "gepflückt", "h", "reife Kirschen"),
  v("reisen", "reise", "reist", "reiste", "gereist", "s", "durch Italien"),
  v("klettern", "klettere", "klettert", "kletterte", "geklettert", "s", "auf den Baum"),
  v("wandern", "wandere", "wandert", "wanderte", "gewandert", "s", "durch das Tal"),
  v("landen", "lande", "landet", "landete", "gelandet", "s", "auf einer Insel"),
  v("stolpern", "stolpere", "stolpert", "stolperte", "gestolpert", "s", "über die Tasche"),
  v("rutschen", "rutsche", "rutscht", "rutschte", "gerutscht", "s", "vom Stuhl"),
  v("stürzen", "stürze", "stürzt", "stürzte", "gestürzt", "s", "in den Schnee"),
];

export const STARK: readonly Verb[] = [
  v("lesen", "lese", "liest", "las", "gelesen", "h", "einen Comic"),
  v("essen", "esse", "isst", "aß", "gegessen", "h", "eine Birne"),
  v("trinken", "trinke", "trinkt", "trank", "getrunken", "h", "einen Kakao"),
  v("singen", "singe", "singt", "sang", "gesungen", "h", "ein Lied"),
  v("schreiben", "schreibe", "schreibt", "schrieb", "geschrieben", "h", "eine Postkarte"),
  v("finden", "finde", "findet", "fand", "gefunden", "h", "einen alten Schlüssel"),
  v("nehmen", "nehme", "nimmt", "nahm", "genommen", "h", "den letzten Keks"),
  v("sehen", "sehe", "sieht", "sah", "gesehen", "h", "einen Fuchs"),
  v("tragen", "trage", "trägt", "trug", "getragen", "h", "den schweren Korb"),
  v("rufen", "rufe", "ruft", "rief", "gerufen", "h", "den Hund"),
  v("helfen", "helfe", "hilft", "half", "geholfen", "h", "dem Nachbarn"),
  v("treffen", "treffe", "trifft", "traf", "getroffen", "h", "die Trainerin"),
  v("werfen", "werfe", "wirft", "warf", "geworfen", "h", "den Ball ins Netz"),
  v("waschen", "wasche", "wäscht", "wusch", "gewaschen", "h", "das Fahrrad"),
  v("schneiden", "schneide", "schneidet", "schnitt", "geschnitten", "h", "den Kuchen"),
  v("halten", "halte", "hält", "hielt", "gehalten", "h", "die Leiter"),
  v("vergessen", "vergesse", "vergisst", "vergaß", "vergessen", "h", "die Brille"),
  v("geben", "gebe", "gibt", "gab", "gegeben", "h", "dem Pony eine Möhre"),
  v("fangen", "fange", "fängt", "fing", "gefangen", "h", "einen dicken Fisch"),
  v("ziehen", "ziehe", "zieht", "zog", "gezogen", "h", "den Schlitten"),
  v("schlafen", "schlafe", "schläft", "schlief", "geschlafen", "h", "im Zelt"),
  v("bitten", "bitte", "bittet", "bat", "gebeten", "h", "um Ruhe"),
  v("gehen", "gehe", "geht", "ging", "gegangen", "s", "in die Bücherei"),
  v("kommen", "komme", "kommt", "kam", "gekommen", "s", "aus dem Haus"),
  v("laufen", "laufe", "läuft", "lief", "gelaufen", "s", "durch den Park"),
  v("fahren", "fahre", "fährt", "fuhr", "gefahren", "s", "an die Nordsee"),
  v("fliegen", "fliege", "fliegt", "flog", "geflogen", "s", "nach Spanien"),
  v("fallen", "falle", "fällt", "fiel", "gefallen", "s", "ins Wasser"),
  v("bleiben", "bleibe", "bleibt", "blieb", "geblieben", "s", "zu Hause"),
  v("springen", "springe", "springt", "sprang", "gesprungen", "s", "in den Teich"),
  v("steigen", "steige", "steigt", "stieg", "gestiegen", "s", "in den Bus"),
  v("kriechen", "krieche", "kriecht", "kroch", "gekrochen", "s", "unter das Bett"),
  v("sinken", "sinke", "sinkt", "sank", "gesunken", "s", "tief in den Schlamm"),
  v("verschwinden", "verschwinde", "verschwindet", "verschwand", "verschwunden", "s", "hinter dem Vorhang"),
];

export const VERBEN: readonly Verb[] = [...SCHWACH, ...STARK];

/** Verben, deren Ergänzung oben ein Akkusativobjekt enthält: Sie bilden das Perfekt mit „haben“, auch wenn sich etwas bewegt */
export const MIT_AKKUSATIV: ReadonlySet<string> = new Set([
  "spielen", "malen", "kaufen", "suchen", "bauen", "öffnen", "kochen", "zeichnen", "füttern", "sammeln", "üben", "basteln", "pflücken",
  "lesen", "essen", "trinken", "singen", "schreiben", "finden", "nehmen", "sehen", "tragen", "rufen", "treffen", "werfen", "waschen",
  "schneiden", "halten", "vergessen", "geben", "fangen", "ziehen",
]);

/** Sätze, bei denen Zeitwörter, „werden“ oder „haben“ und „sein“ als Vollverb in die Irre führen können */
export const FALLEN: readonly { satz: string; zeit: Zeit }[] = [
  { satz: "Morgen fahren wir in den Zoo.", zeit: "ps" },
  { satz: "Nächste Woche beginnt der Schwimmkurs.", zeit: "ps" },
  { satz: "Ida wird im Juni zwölf Jahre alt.", zeit: "ps" },
  { satz: "Der Himmel wird langsam dunkel.", zeit: "ps" },
  { satz: "Heute Abend kommt Onkel Farid zu Besuch.", zeit: "ps" },
  { satz: "Seit gestern habe ich Schnupfen.", zeit: "ps" },
  { satz: "Gleich sind wir am Bahnhof.", zeit: "ps" },
  { satz: "Mein Bruder wird immer größer.", zeit: "ps" },
  { satz: "In den Ferien besuche ich meine Oma.", zeit: "ps" },
  { satz: "Gestern hatte ich großen Hunger.", zeit: "pt" },
  { satz: "Der Saft war viel zu süß.", zeit: "pt" },
  { satz: "Plötzlich wurde es ganz still.", zeit: "pt" },
  { satz: "Nach dem Regen wurden die Wege matschig.", zeit: "pt" },
  { satz: "Wir hatten damals einen kleinen Hund.", zeit: "pt" },
  { satz: "Er war schon immer sehr neugierig.", zeit: "pt" },
  { satz: "Auf einmal bekam die Vase einen Sprung.", zeit: "pt" },
  { satz: "Morgen, so dachte sie, begann das große Abenteuer.", zeit: "pt" },
  { satz: "Jetzt habe ich alles verstanden.", zeit: "pf" },
  { satz: "Du bist aber groß geworden!", zeit: "pf" },
  { satz: "Heute haben wir nichts aufbekommen.", zeit: "pf" },
  { satz: "Er ist gerade eben eingeschlafen.", zeit: "pf" },
  { satz: "Seit Montag hat es nicht mehr geregnet.", zeit: "pf" },
  { satz: "Gleich nach dem Essen ist sie verschwunden.", zeit: "pf" },
  { satz: "Ich habe heute früher freibekommen.", zeit: "pf" },
  { satz: "Die Suppe ist kalt geworden.", zeit: "pf" },
  { satz: "Sie hat ihren Schlüssel verloren.", zeit: "pf" },
  { satz: "Der Film hatte schon längst begonnen.", zeit: "pq" },
  { satz: "Wir hatten vorher schon gegessen.", zeit: "pq" },
  { satz: "Sie hatte den Zettel längst gelesen.", zeit: "pq" },
  { satz: "Der Bus war bereits abgefahren.", zeit: "pq" },
  { satz: "Er hatte vor dem Klingeln alles eingepackt.", zeit: "pq" },
  { satz: "Ich war noch nie so weit gelaufen.", zeit: "pq" },
  { satz: "Das Eis war in der Sonne weich geworden.", zeit: "pq" },
  { satz: "Vorher hatte niemand etwas bemerkt.", zeit: "pq" },
  { satz: "Wir werden bald umziehen.", zeit: "fu" },
  { satz: "Du wirst das sicher schaffen.", zeit: "fu" },
  { satz: "Morgen wird es wohl schneien.", zeit: "fu" },
  { satz: "Ich werde dir beim Aufräumen helfen.", zeit: "fu" },
  { satz: "Die Raupe wird ein Schmetterling werden.", zeit: "fu" },
  { satz: "Ihr werdet euch wundern.", zeit: "fu" },
  { satz: "Später werde ich Tierärztin werden.", zeit: "fu" },
  { satz: "Er wird gleich anrufen.", zeit: "fu" },
  { satz: "Die Kinder werden den Pokal gewinnen.", zeit: "fu" },
];
