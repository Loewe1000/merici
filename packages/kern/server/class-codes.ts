// Liste mit Codes: Name und Pseudonym (K-7QX2) je Kind, wie sie der Merici-Zugang für KI-Assistenten nutzt. Die Lehrkraft trägt z. B. Punkte
// einer Klassenarbeit daneben ein, löscht die Namensspalte und gibt nur Code und Punkte weiter. Zugriff und Protokoll prüft die Route der App.
import { buildXlsx } from "./xlsx.ts";

export function classCodesXlsx(className: string, students: readonly { id: string; name: string }[], codes: ReadonlyMap<string, string>) {
  const kids = [...students].sort((a, b) => a.name.localeCompare(b.name, "de"));
  return buildXlsx([{
    name: "Codes",
    widths: [32, 12],
    rows: [
      [{ v: `Codes der Klasse ${className}`, s: "title" }],
      [{ v: "Vor dem Weitergeben die Spalte Name löschen. Der Code bleibt für dieses Kind in dieser Klasse immer gleich.", s: "muted" }],
      [],
      [{ v: "Name", s: "head" }, { v: "Code", s: "head" }],
      ...kids.map((kid) => [kid.name, codes.get(kid.id) ?? ""]),
    ],
  }], `Codes ${className}`);
}
