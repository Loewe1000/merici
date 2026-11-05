// Variablen in HTML-Feldern und auf Tasten wie in der Formel (MathML): kursive Buchstaben der Formelschrift
// (Unicode „Mathematical Italic“, z. B. 𝑎 𝑥), nicht schräggestellte Normalbuchstaben – so sehen „a“ in Aufgabe, Feld und Taste gleich aus.

/** a–z / A–Z → mathematisch kursiv (h = U+210E „Planck“-Lücke); alles andere unverändert */
export function mathItalic(text: string): string {
  return text.replace(/[a-zA-Z]/g, (ch) => {
    if (ch === "h") return "ℎ";
    const code = ch.charCodeAt(0);
    return String.fromCodePoint(code >= 97 ? 0x1D44E + (code - 97) : 0x1D434 + (code - 65));
  });
}
