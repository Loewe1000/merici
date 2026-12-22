// Regeln für Namen und Beschriftungen in Matheschrift (gemeinsam für varmark.ts der Apps und labelName.ts).

/** Kleinbuchstaben, die auch Einheiten sind (Ar, Tag, Gramm, Stunde, Liter, Meter, Sekunde, Tonne) */
export const UNIT_LETTERS = new Set(["a", "d", "g", "h", "l", "m", "s", "t"]);

/** Wörter davor, hinter denen ein Großbuchstabe eine Beschriftung ist (bleibt aufrecht) */
export const LABEL_BEFORE = new RegExp(String.raw`(?:^|[^\p{L}])(?:Spalten?|Stellen?|Zeilen?|Planquadrate?s?|Feld(?:er)?|Note|Plan|Typ|Gruppen?|Klassen?|Variante|Antwort|Option|Tabelle|Liste|Karten?|Team|Urnen?|Glücksrad|Rad|Tarife?s?|Angebote?s?|Firma|Anbieter|Sorten?|Spieler(?:in)?|Weg|Route|Strategie|Methode|Fall|Bild|Abbildung|Figur(?:en)?|Körper|Netz|Laden|Geschäft|Haus|Gebäude|Schule|Stadt|Ort|Dorf|Insel|Station|Haltestelle|Maschine|Kurs|Vitamin|Blutgruppe|Größe|Format|Modell|Version|Produkt|Paket|Fahrzeug|Auto|Zug|Bus|Linie|Gleis|Box|Kiste|Beutel|Säule|Würfel|Münze|Kandidat(?:in)?|Partei|Verein|Mannschaft|Kategorie|Stufe|Niveau|Abschnitt|Teil|Aufgabe|Satz|Regel|Bereich|Zone|Halle|Raum|Saal|Block|Reihe|Sektor|Feld)\s+$`, "u");

/** Großbuchstaben-Gruppen, die Abkürzungen/Wörter sind */
export const ABBR = new Set(["LE", "FE", "VE", "ME", "GE", "DIN", "GPS", "EU", "USA", "TV", "CD", "PC", "ICE", "KI", "ID", "OK", "PS", "LED", "DNA", "UV", "SMS", "BMI", "IQ", "PIN", "MB", "GB", "KB", "TB", "AG", "CO", "UFO", "WC", "PKW", "LKW", "BRD", "DDR", "MINT", "NRW", "UN", "UNO", "WM", "EM", "FC", "VfB", "TSV", "BVB", "HSV", "DB", "ZDF", "ARD", "RTL", "JPG", "PDF", "HTML", "URL", "WLAN", "USB", "CPU", "RAM", "MP", "EG", "OG", "UG", "DG"]);

/** römische Zahlen (Quadrant II, Regel III) */
export const ROMAN = /^(?:I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/;
