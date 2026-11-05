// Zeile „Kurs: <Titel>“ am Ende eines Kapitels im Aufgaben-Katalog (Kurse mit Thema = dieses Kapitel, src/sim/kurse.ts).
// Kinder sehen nur freigegebene Kurse; Lehrkräfte alle (mit „Ausprobieren“). Wird nachgeladen (lazy), weil die Kursdaten groß sind.
import { Play } from "lucide-react";
import { kurseZumKapitel } from "../kurse";
import { kursSichtbar, sichtbareKapitel } from "./freigabe";
import { useKurse } from "./useKurse";
import "./kursui.css";

export function KapitelKurse({ kapitelId, role }: { kapitelId: string; role: "student" | "teacher" }) {
  const { laedt, zugang } = useKurse();
  const alle = kurseZumKapitel(kapitelId);
  if (alle.length === 0 || laedt) return null;
  if (role === "student" && !zugang) return null; // Gäste: keine Freigaben, keine Kurse
  const kurse = role === "teacher" ? alle : alle.filter((k) => kursSichtbar(zugang, k) && sichtbareKapitel(zugang, k).length > 0);
  if (kurse.length === 0) return null;
  return (
    <ul className="kapitel-kurse" aria-label="Kurse zu diesem Kapitel">
      {kurse.map((k) => (
        <li key={k.id}>
          <span className="kapitel-kurse-label">Kurs:</span>{" "}
          {role === "teacher"
            ? <>{k.titel} <a className="button ghost small" href={`#/kurs/${k.id}`}><Play size={16} aria-hidden="true" /> Ausprobieren</a></>
            : <a href={`#/kurs/${k.id}`}>{k.titel}</a>}
        </li>
      ))}
    </ul>
  );
}
