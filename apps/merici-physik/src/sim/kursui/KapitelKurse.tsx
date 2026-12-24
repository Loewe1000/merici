// Kachel mit Bild, Titel und Stand eines Kurses im Aufgaben-Katalog (Kurse mit Thema = dieses Kapitel, src/sim/kurse.ts): bei dem Abschnitt, zu dem ein Kapitel des Kurses gehört
// (KursKapitel.uebung), sonst am Ende des Kapitels.
// Kinder sehen nur freigegebene Kurse; Lehrkräfte alle. Wird nachgeladen (lazy), weil die Kursdaten groß sind.
import { ChevronRight } from "lucide-react";
import { pflichtLevel } from "../kern/kurs";
import { kurseZumKapitel, type KursEintrag } from "../kurse";
import type { KursZugang } from "./api";
import { kursSichtbar, sichtbareKapitel } from "./freigabe";
import { KursBild } from "./KursBild";
import { fortschrittSpeicher } from "./speicher";
import { useKurse } from "./useKurse";
import "./kursui.css";

export function KapitelKurse({ kapitelId, abschnittId, ohne = [], role }: { kapitelId: string; /** nur Kurse zu diesem Abschnitt */ abschnittId?: string; /** Abschnitte, die ihre Kurse selbst zeigen: diese Kurse hier weglassen */ ohne?: readonly string[]; role: "student" | "teacher" }) {
  const { laedt, zugang } = useKurse();
  const alle = kurseZumKapitel(kapitelId);
  if (alle.length === 0 || laedt) return null;
  if (role === "student" && !zugang) return null; // Gäste: keine Freigaben, keine Kurse
  // Abschnitte, zu denen der Kurs etwas zeigt (für Kinder nur aus freigegebenen Kapiteln)
  const zu = (k: (typeof alle)[number]) => (role === "teacher" ? k.kapitel : sichtbareKapitel(zugang, k)).map((c) => c.uebung);
  const offen = role === "teacher" ? alle : alle.filter((k) => kursSichtbar(zugang, k) && sichtbareKapitel(zugang, k).length > 0);
  const kurse = offen.filter((k) => (abschnittId ? zu(k).includes(abschnittId) : !zu(k).some((id) => id && ohne.includes(id))));
  if (kurse.length === 0) return null;
  return (
    <ul className="kapitel-kurse" aria-label={abschnittId ? "Kurse zu diesem Abschnitt" : "Kurse zu diesem Kapitel"}>
      {kurse.map((k) => (
        <li key={k.id}>
          <a className="kapitel-kurs" href={`#/kurs/${k.id}`}>
            <span className="kapitel-kurs-bild"><KursBild id={k.id} /></span>
            <span className="kapitel-kurs-text">
              <span className="kapitel-kurs-titel">{k.titel}</span>
              <span className="kapitel-kurs-art">{role === "teacher" ? "Kurs ausprobieren" : standText(k, zugang)}</span>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** „Kurs“, sobald etwas geschafft ist mit Stand */
function standText(kurs: KursEintrag, zugang: KursZugang | null): string {
  const stand = fortschrittSpeicher().lesen(kurs.id);
  const level = sichtbareKapitel(zugang, kurs).flatMap((k) => pflichtLevel(k.level));
  const fertig = level.filter((l) => stand[l.id]?.geschafft).length;
  return fertig === 0 ? "Kurs" : fertig === level.length ? "Kurs · geschafft" : `Kurs · ${fertig} von ${level.length} Level`;
}
