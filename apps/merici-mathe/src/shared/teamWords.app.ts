// Wörter für die Teamnamen der Challenges (Weiche des Kerns: packages/kern/src/shared/teamNames.ts).
// Tiernamen im Plural (Schlüssel wie in teamNames.ts) und Eigenschaften für Klasse 10 und älter mit Mathe-Wortspiel.
export const teamWords = {
  plurals: {
    hase: "Rechenhasen",
    eichhoernchen: "Zahlenhörnchen",
    schildkroete: "Formelschildkröten",
    schnecke: "Mathe-Schnecken",
    vogel: "Zahlenvögel",
    spatz: "Rechenspatzen",
    fisch: "Zahlenfische",
    katze: "Rechenkatzen",
    hund: "Zahlenhunde",
    kaefer: "Rechenkäfer",
  } as Record<string, string>,
  older: [
    "konvergenten", "differenzierbaren", "stetigen", "rationalen", "symmetrischen",
    "parallelen", "orthogonalen", "kongruenten", "ganzzahligen", "periodischen",
    "stationären", "asymptotischen", "exponentiellen", "logarithmischen", "proportionalen",
    "quadratischen", "linearen", "integrierenden", "invarianten", "äquivalenten",
    "diskreten", "monotonen", "imaginären", "transzendenten", "abzählbaren",
  ],
};
