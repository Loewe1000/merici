// Zeile „Kurs: <Titel>“ im Aufgaben-Katalog (Kurse mit Thema = dieses Kapitel, src/sim/kurse.ts): bei dem Abschnitt, zu dem ein Kapitel des Kurses gehört
// (KursKapitel.uebung), sonst am Ende des Kapitels.
// Kinder sehen nur freigegebene Kurse; Lehrkräfte alle (mit „Ausprobieren“). Wird nachgeladen (lazy), weil die Kursdaten groß sind.
import { Play } from "lucide-react";
import { kurseZumKapitel } from "../kurse";
import { kursSichtbar, sichtbareKapitel } from "./freigabe";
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
          <span className="kapitel-kurse-label">Kurs:</span>{" "}
          {role === "teacher"
            ? <>{k.titel} <a className="button ghost small" href={`#/kurs/${k.id}`}><Play size={16} aria-hidden="true" /> Ausprobieren</a></>
            : <a href={`#/kurs/${k.id}`}>{k.titel}</a>}
        </li>
      ))}
    </ul>
  );
}
