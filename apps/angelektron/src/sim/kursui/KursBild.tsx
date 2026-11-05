// Vorschaubild eines Simulations-Kurses: Aufnahme der Bühne aus public/kurse/<kurs>.webp (neu erzeugen: scripts/kurs-vorschaubilder.sh).
// Fehlt das Bild (neuer Kurs), bleibt die Stelle leer statt eines kaputten Bildes. Rein schmückend: Titel steht daneben.
import { useState } from "react";

export const kursBildSrc = (id: string) => `/kurse/${id}.webp`;

export function KursBild({ id, className }: { id: string; className?: string }) {
  const [fehlt, setFehlt] = useState(false);
  if (fehlt) return null;
  return <img className={className} src={kursBildSrc(id)} alt="" width={800} height={500} loading="lazy" decoding="async" onError={() => setFehlt(true)} />;
}
