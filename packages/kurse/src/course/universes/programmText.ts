/** Zeilen als Python-Programm mit abschließendem Zeilenumbruch. */
export const py = (...zeilen: string[]) => zeilen.join("\n") + "\n";
