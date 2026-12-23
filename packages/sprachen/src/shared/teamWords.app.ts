// Wörter für die Teamnamen der Challenges (Weiche des Kerns: packages/kern/src/shared/teamNames.ts).
// Tiernamen im Plural (Schlüssel wie in teamNames.ts) und Eigenschaften für Klasse 10 und älter mit Sprach-Wortspiel.
export const teamWords = {
  plurals: {
    hase: "Silbenhasen",
    eichhoernchen: "Wörterhörnchen",
    schildkroete: "Satzschildkröten",
    schnecke: "Verbschnecken",
    vogel: "Vokalvögel",
    spatz: "Sprachspatzen",
    fisch: "Fragefische",
    katze: "Komma-Katzen",
    hund: "Dialoghunde",
    kaefer: "Buchstabenkäfer",
  } as Record<string, string>,
  older: [
    "wortgewandten", "sprachbegabten", "redegewandten", "schlagfertigen", "mehrsprachigen",
    "poetischen", "rhetorischen", "lyrischen", "epischen", "dramatischen",
    "konjugierten", "deklinierten", "gesteigerten", "bildhaften", "doppeldeutigen",
    "gereimten", "betonten", "fließenden", "druckreifen", "belesenen",
    "pointierten", "eloquenten", "metaphorischen", "dialogischen", "originellen",
  ],
};
