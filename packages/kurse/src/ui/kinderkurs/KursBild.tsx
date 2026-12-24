// Vorschaubild eines Kurses, rein schmückend: Der Titel steht daneben. Lädt es nicht, bleibt die Stelle leer.
import { useState } from "react";
import { mitBasis } from "@schule/kern/src/basis";
import type { KinderKurs } from "./kurs";

export function KursBild({ kurs }: { kurs: KinderKurs }) {
  const [fehlt, setFehlt] = useState(false);
  if (fehlt || !kurs.bild) return null;
  return <img className="kikurs-bild" src={mitBasis(kurs.bild)} alt="" width={800} height={500} decoding="async" onError={() => setFehlt(true)} />;
}
