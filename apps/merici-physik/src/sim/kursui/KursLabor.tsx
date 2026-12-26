// Freies Experimentieren eines Kurses (#/kurs/<id>/labor): der Versuch ohne Aufgabe, alle Regler frei, Messtabelle und Auswertung an.
// Die Lehrkraft schaltet es je Klasse frei (Server: course_labs, Zugang openLabCourseIds); es zählt keinen Fortschritt und meldet nichts.
import { useState } from "react";
import { useUngespeichert } from "@schule/kern/src/ui/ungespeichert";
import { useKursMelden, type MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { RichText } from "../../ui/content/richText";
import { istVersuch } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { SimPlayer } from "../ui/SimPlayer";
import "./kursui.css";

/** Fragen zum Nachdenken aus den Leveln des Kurses als Anregung (höchstens vier, ohne Doppelte) */
function anregungen(kurs: KursEintrag): string[] {
  const alle = kurs.kapitel.flatMap((k) => k.level).map((l) => (istVersuch(l) ? l.fragen?.vorher : undefined)).filter((t): t is string => !!t);
  return [...new Set(alle)].slice(0, 4);
}

export function KursLabor({ kurs, vorschau = false, person }: { person: MeldendePerson; kurs: KursEintrag; /** Lehrkraft sieht die Seite, auch wenn sie für Kinder noch nicht freigeschaltet ist */ vorschau?: boolean }) {
  const ideen = anregungen(kurs);
  const { oeffne: melde, dialog } = useKursMelden(person);
  const [messwerte, setMesswerte] = useState(false);
  useUngespeichert(messwerte, "Messwerte aus dem freien Experimentieren sind nicht gespeichert und gehen verloren.");
  return (
    <main className="kurs-level kurs-labor-frei">
      <SimPlayer
        simId={kurs.sim!}
        tabelle
        auswertung
        spulendaten
        onTabelle={(_, alle) => setMesswerte(alle.zeilen.length > 0)}
        labor={{
          frei: true,
          titel: "Freies Experimentieren",
          zurueck: { href: `#/kurs/${kurs.id}`, text: "Kurs" },
          vorschau: vorschau ? "Kinder sehen diese Seite erst, wenn du das freie Experimentieren für die Klasse freischaltest." : undefined,
          onMelden: (stand, danach) => melde({ id: kurs.id, titel: kurs.titel, art: "kurs", stand: `Seite: Freies Experimentieren\n${stand}` }, danach),
          fuss: (a) => a.tabelle && <button type="button" className="kr-haupt mt-uebernehmen" onClick={a.messen}>Messwert übernehmen</button>,
          inhalt: () => ideen.length > 0 && (
            <div className="kurs-frage">
              <strong>Ideen zum Ausprobieren:</strong>
              <ul className="kurs-labor-ideen">{ideen.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ul>
            </div>
          ),
        }}
      />
      {dialog}
    </main>
  );
}
