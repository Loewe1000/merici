// Wörter für die Teamnamen der Challenges (Weiche des Kerns: packages/kern/src/shared/teamNames.ts).
// Tiernamen im Plural (Schlüssel wie in teamNames.ts) und Eigenschaften für Klasse 10 und älter mit Physik-Wortspiel.
export const teamWords = {
  plurals: {
    hase: "Messhasen",
    eichhoernchen: "Wellenhörnchen",
    schildkroete: "Energieschildkröten",
    schnecke: "Pendel-Schnecken",
    vogel: "Lichtvögel",
    spatz: "Messspatzen",
    fisch: "Stromfische",
    katze: "Versuchskatzen",
    hund: "Magnethunde",
    kaefer: "Laborkäfer",
  } as Record<string, string>,
  older: [
    "kinetischen", "potenziellen", "elastischen", "magnetischen", "elektrischen",
    "schwingenden", "gedämpften", "harmonischen", "resonanten", "kohärenten",
    "thermischen", "adiabatischen", "gravitativen", "relativistischen", "quantisierten",
    "radioaktiven", "geladenen", "polarisierten", "transversalen", "longitudinalen",
    "supraleitenden", "stationären", "idealen", "proportionalen", "linearen",
  ],
};
