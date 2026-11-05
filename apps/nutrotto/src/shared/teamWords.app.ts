// Wörter für die Teamnamen der Challenges (Weiche des Kerns: packages/kern/src/shared/teamNames.ts).
// Tiernamen im Plural (Schlüssel wie in teamNames.ts) und Eigenschaften für Klasse 10 und älter mit Informatik-Wortspiel.
export const teamWords = {
  plurals: {
    hase: "Codehasen",
    eichhoernchen: "Bithörnchen",
    schildkroete: "Schleifenschildkröten",
    schnecke: "Code-Schnecken",
    vogel: "Bitvögel",
    spatz: "Codespatzen",
    fisch: "Datenfische",
    katze: "Codekatzen",
    hund: "Bytehunde",
    kaefer: "Debug-Käfer",
  } as Record<string, string>,
  older: [
    "rekursiven", "iterativen", "binären", "parallelen", "asynchronen",
    "synchronen", "booleschen", "ganzzahligen", "hexadezimalen", "verschachtelten",
    "modularen", "deterministischen", "optimierten", "dynamischen", "statischen",
    "virtuellen", "logischen", "zyklischen", "effizienten", "elementaren",
    "kompilierten", "symmetrischen", "diskreten", "zufälligen", "periodischen",
  ],
};
