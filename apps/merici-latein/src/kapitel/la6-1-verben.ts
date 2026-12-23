// Verben der a- und e-Konjugation und esse, mit den deutschen Formen.

export interface Verb {
  inf: string;
  konj: "a" | "e" | "esse";
  /** sechs Präsensformen: 1. bis 3. Person Singular, dann Plural */
  formen: readonly string[];
  /** deutsch in derselben Reihenfolge, mit Pronomen */
  de: readonly string[];
  deInf: string;
}

const PRONOMEN = ["ich", "du", "er/sie", "wir", "ihr", "sie"];
/** `deutsch`: sechs Formen ohne Pronomen, mit Komma getrennt */
function verb(konj: "a" | "e", stamm: string, deInf: string, deutsch: string): Verb {
  const enden = konj === "a" ? ["o", "as", "at", "amus", "atis", "ant"] : ["eo", "es", "et", "emus", "etis", "ent"];
  return {
    inf: stamm + (konj === "a" ? "are" : "ere"),
    konj,
    formen: enden.map((e) => stamm + e),
    de: deutsch.split(",").map((d, i) => `${PRONOMEN[i]} ${d.trim()}`),
    deInf,
  };
}

export const A_VERBEN: readonly Verb[] = [
  verb("a", "am", "lieben", "liebe, liebst, liebt, lieben, liebt, lieben"),
  verb("a", "clam", "schreien", "schreie, schreist, schreit, schreien, schreit, schreien"),
  verb("a", "laud", "loben", "lobe, lobst, lobt, loben, lobt, loben"),
  verb("a", "voc", "rufen", "rufe, rufst, ruft, rufen, ruft, rufen"),
  verb("a", "port", "tragen", "trage, trägst, trägt, tragen, tragt, tragen"),
  verb("a", "cant", "singen", "singe, singst, singt, singen, singt, singen"),
  verb("a", "labor", "arbeiten", "arbeite, arbeitest, arbeitet, arbeiten, arbeitet, arbeiten"),
  verb("a", "spect", "betrachten", "betrachte, betrachtest, betrachtet, betrachten, betrachtet, betrachten"),
  verb("a", "salt", "tanzen", "tanze, tanzt, tanzt, tanzen, tanzt, tanzen"),
  verb("a", "narr", "erzählen", "erzähle, erzählst, erzählt, erzählen, erzählt, erzählen"),
  verb("a", "rog", "fragen", "frage, fragst, fragt, fragen, fragt, fragen"),
  verb("a", "salut", "begrüßen", "begrüße, begrüßt, begrüßt, begrüßen, begrüßt, begrüßen"),
  verb("a", "intr", "eintreten", "trete ein, trittst ein, tritt ein, treten ein, tretet ein, treten ein"),
  verb("a", "exspect", "erwarten", "erwarte, erwartest, erwartet, erwarten, erwartet, erwarten"),
  verb("a", "pugn", "kämpfen", "kämpfe, kämpfst, kämpft, kämpfen, kämpft, kämpfen"),
  verb("a", "navig", "segeln", "segle, segelst, segelt, segeln, segelt, segeln"),
  verb("a", "habit", "wohnen", "wohne, wohnst, wohnt, wohnen, wohnt, wohnen"),
  verb("a", "festin", "eilen", "eile, eilst, eilt, eilen, eilt, eilen"),
  verb("a", "orn", "schmücken", "schmücke, schmückst, schmückt, schmücken, schmückt, schmücken"),
  verb("a", "monstr", "zeigen", "zeige, zeigst, zeigt, zeigen, zeigt, zeigen"),
  verb("a", "aedific", "bauen", "baue, baust, baut, bauen, baut, bauen"),
  verb("a", "nat", "schwimmen", "schwimme, schwimmst, schwimmt, schwimmen, schwimmt, schwimmen"),
  verb("a", "vol", "fliegen", "fliege, fliegst, fliegt, fliegen, fliegt, fliegen"),
  verb("a", "liber", "befreien", "befreie, befreist, befreit, befreien, befreit, befreien"),
  verb("a", "serv", "retten", "rette, rettest, rettet, retten, rettet, retten"),
];

export const E_VERBEN: readonly Verb[] = [
  verb("e", "mon", "ermahnen", "ermahne, ermahnst, ermahnt, ermahnen, ermahnt, ermahnen"),
  verb("e", "vid", "sehen", "sehe, siehst, sieht, sehen, seht, sehen"),
  verb("e", "hab", "haben", "habe, hast, hat, haben, habt, haben"),
  verb("e", "tac", "schweigen", "schweige, schweigst, schweigt, schweigen, schweigt, schweigen"),
  verb("e", "sed", "sitzen", "sitze, sitzt, sitzt, sitzen, sitzt, sitzen"),
  verb("e", "rid", "lachen", "lache, lachst, lacht, lachen, lacht, lachen"),
  verb("e", "gaud", "sich freuen", "freue mich, freust dich, freut sich, freuen uns, freut euch, freuen sich"),
  verb("e", "tim", "fürchten", "fürchte, fürchtest, fürchtet, fürchten, fürchtet, fürchten"),
  verb("e", "respond", "antworten", "antworte, antwortest, antwortet, antworten, antwortet, antworten"),
  verb("e", "doc", "lehren", "lehre, lehrst, lehrt, lehren, lehrt, lehren"),
  verb("e", "mov", "bewegen", "bewege, bewegst, bewegt, bewegen, bewegt, bewegen"),
  verb("e", "ten", "halten", "halte, hältst, hält, halten, haltet, halten"),
  verb("e", "man", "bleiben", "bleibe, bleibst, bleibt, bleiben, bleibt, bleiben"),
  verb("e", "iac", "liegen", "liege, liegst, liegt, liegen, liegt, liegen"),
  verb("e", "par", "gehorchen", "gehorche, gehorchst, gehorcht, gehorchen, gehorcht, gehorchen"),
  verb("e", "fl", "weinen", "weine, weinst, weint, weinen, weint, weinen"),
  verb("e", "del", "zerstören", "zerstöre, zerstörst, zerstört, zerstören, zerstört, zerstören"),
];

export const ESSE: Verb = {
  inf: "esse",
  konj: "esse",
  formen: ["sum", "es", "est", "sumus", "estis", "sunt"],
  de: ["ich bin", "du bist", "er/sie ist", "wir sind", "ihr seid", "sie sind"],
  deInf: "sein",
};

export const VERBEN: readonly Verb[] = [...A_VERBEN, ...E_VERBEN];

export const PERSON_NAME = ["1. Person Singular", "2. Person Singular", "3. Person Singular", "1. Person Plural", "2. Person Plural", "3. Person Plural"] as const;
export const ENDUNG = ["-o oder -m", "-s", "-t", "-mus", "-tis", "-nt"] as const;
export const KONJ_NAME: Record<Verb["konj"], string> = { a: "a-Konjugation", e: "e-Konjugation", esse: "unregelmäßiges Verb esse" };
