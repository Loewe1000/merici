// Wörter für die Teamnamen der Challenges (Weiche des Kerns: packages/kern/src/shared/teamNames.ts).
// Tiernamen im Plural (Schlüssel wie in teamNames.ts) und Eigenschaften für Klasse 10 und älter mit Musik-Wortspiel.
export const teamWords = {
  plurals: {
    hase: "Notenhasen",
    eichhoernchen: "Taktigel",
    schildkroete: "Pausenschildkröten",
    schnecke: "Klangschnecken",
    vogel: "Notenvögel",
    spatz: "Tonspatzen",
    fisch: "Taktfische",
    katze: "Klangkatzen",
    hund: "Rhythmushunde",
    kaefer: "Melodiekäfer",
  } as Record<string, string>,
  older: [
    "harmonischen", "rhythmischen", "melodischen", "chromatischen", "diatonischen",
    "synkopierten", "punktierten", "taktfesten", "mehrstimmigen", "polyphonen",
    "dynamischen", "akustischen", "klangvollen", "tonalen", "pulsierenden",
    "zweistimmigen", "vierstimmigen", "lyrischen", "virtuosen", "symphonischen",
    "kontrapunktischen", "expressiven", "improvisierten", "gestimmten", "synchronen",
  ],
};
