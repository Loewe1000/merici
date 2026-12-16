// Freies Experimentieren eines Kurses (#/kurs/<id>/labor): der Versuch ohne Aufgabe, alle Regler frei, Messtabelle und Auswertung an.
// Die Lehrkraft schaltet es je Klasse frei (Server: course_labs, Zugang openLabCourseIds); es zählt keinen Fortschritt und meldet nichts.
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { RichText } from "../../ui/content/richText";
import { istErklaer } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { SimPlayer } from "../ui/SimPlayer";
import "./kursui.css";

/** Fragen zum Nachdenken aus den Leveln des Kurses als Anregung (höchstens vier, ohne Doppelte) */
function anregungen(kurs: KursEintrag): string[] {
  const alle = kurs.kapitel.flatMap((k) => k.level).map((l) => (!istErklaer(l) ? l.fragen?.vorher : undefined)).filter((t): t is string => !!t);
  return [...new Set(alle)].slice(0, 4);
}

export function KursLabor({ kurs, vorschau = false }: { kurs: KursEintrag; /** Lehrkraft sieht die Seite, auch wenn sie für Kinder noch nicht freigeschaltet ist */ vorschau?: boolean }) {
  const ideen = anregungen(kurs);
  const [messwerte, setMesswerte] = useState(false);
  useUngespeichert(messwerte, "Messwerte aus dem freien Experimentieren sind nicht gespeichert und gehen verloren.");
  const navigation = (
    <>
      <a className="labor-chip" href={`#/kurs/${kurs.id}`}><ChevronLeft size={18} aria-hidden="true" /> Kurs</a>
      <span className="labor-chip">Freies Experimentieren</span>
      {vorschau && <span className="labor-chip labor-vorschau" title="Kinder sehen diese Seite erst, wenn du das freie Experimentieren für die Klasse freischaltest.">Vorschau</span>}
    </>
  );
  return (
    <main className="kurs-level kurs-labor-frei">
      <SimPlayer
        simId={kurs.sim}
        tabelle
        auswertung
        spulendaten
        onTabelle={(_, alle) => setMesswerte(alle.zeilen.length > 0)}
        levelId={`${kurs.id}:labor`}
        anzeigen={[]}
        labor={{
          navigation,
          aufgabe: {
            titel: "Freies Experimentieren",
            inhalt: (
              <div className="kurs-labor-aufgabe">
                <p className="kurs-kapitelname">{kurs.titel}</p>
                <p className="kurs-aufgabe-text">Keine Aufgabe, alle Regler frei. Nichts wird gespeichert oder bewertet.</p>
                {ideen.length > 0 && (
                  <>
                    <p className="kurs-aufgabe-text"><strong>Ideen zum Ausprobieren:</strong></p>
                    <ul className="kurs-labor-ideen">{ideen.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ul>
                  </>
                )}
              </div>
            ),
          },
        }}
      />
    </main>
  );
}
