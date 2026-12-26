// Zufallslagen: Sorten für den Erzeuger und Saatzahlen, deren Labore geprüft sind (lösbar, mit Augenmaß oder Raten selten zu schaffen).
// Neu suchen, sobald sich erzeuge.js ändert: Dieselbe Saat gibt sonst ein anderes Labor.
export const SORTEN = {
  zehntel: { kammern: [6, 7], schleime: [3, 3], platten: 1, art: "zehntel", flaechen: [5, 40], zuege: [6, 10] },
  platten: { kammern: 7, schleime: [3, 4], platten: 2, art: "zehntel", flaechen: [5, 40], zuege: [7, 11] },
  terme: { kammern: [6, 7], schleime: [3, 3], platten: 1, art: "term", flaechen: [5, 40], zuege: [6, 10] },
  pumpe: { kammern: [6, 7], schleime: [2, 3], platten: 1, geraete: ["pumpe"], art: "gemischt", flaechen: [4, 13], zuege: [6, 11], summe: 30 },
  messer: { kammern: 7, schleime: [2, 3], platten: 1, geraete: ["messer"], art: "gemischt", flaechen: [6, 40], zuege: [6, 11] },
};
export const SAATEN = {
  zehntel: [
    750, 1281, 5806, 12361, 14098, 14536, 15134, 15321, 18309, 18516, 32279, 33843, 34217, 35175, 35700, 35825, 35940, 36241, 38212, 39767, 40086,
    42144, 44529, 44809, 45973, 46386, 47933, 49362, 49550, 51216,
  ],
  platten: [
    4524, 19749, 29636, 35270, 35819, 42210, 51851, 57045, 61061, 67118, 70864, 76615, 78426, 83698, 85977, 87901, 91358, 98222, 103436, 104974,
    109793, 117126, 118233, 122292, 122713, 124302, 126999,
  ],
  terme: [
    887, 11995, 19348, 24973, 69817, 90499, 93772, 107197, 126849, 133934, 139600, 141949, 196113, 197254, 206728, 233812, 249988, 259900, 261299,
    301689, 306871, 337420, 373225, 384979, 386348, 400543, 408099, 409560, 419757, 426846, 433309, 435728,
  ],
  pumpe: [
    85342, 940803, 1244914, 2109332, 2338245, 2498704, 2523746, 2753928, 2969215, 3063993, 4226536, 4596129, 4608828, 4612633, 4641772, 4809800,
    4835281, 5247339, 5287955, 5833650, 6338673, 6541608, 6747690, 6936242, 7335302,
  ],
  messer: [
    1955, 11742, 102525, 238686, 528465, 541769, 605969, 625188, 639369, 743116, 766508, 888059, 894177, 932483, 1011470, 1058640, 1099026,
    1144998, 1177139, 1300141, 1307521, 1364261, 1479432,
  ],
};
