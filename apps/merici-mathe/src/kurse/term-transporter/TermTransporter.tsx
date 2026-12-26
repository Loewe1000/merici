// Level des Kurses „Term-Transporter“: Aufgabe, Prüfung und Rückmeldung bringt das Spiel selbst mit; hier werden Level und Stand
// verbunden.
import { useEffect, useRef, useState } from "react";
import { meldeStelle, type LevelAnsichtProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { spielLevel } from "../kurse";
import { Halle } from "./Halle";
import { starteSpiel, type Spiel } from "./spiel/index.js";

export function TermTransporter(props: LevelAnsichtProps) {
  const [spiel, setSpiel] = useState<Spiel | null>(null);
  // Das Spiel überlebt den Levelwechsel; seine Meldungen meinen immer das Level, das gerade offen ist
  const jetzt = useRef(props);
  jetzt.current = props;

  useEffect(() => { spiel?.starte(spielLevel(props.levelId)); }, [spiel, props.levelId]);

  return (
    <Halle<Spiel>
      zurueckText="Zurück zum Kurs"
      zurueck={() => props.oeffne()}
      stelle={meldeStelle(props.kurs, props.levelId)}
      person={props.person}
      onSpiel={setSpiel}
      starte={(element, rahmen) => starteSpiel(element, {
        ...rahmen,
        melde: {
          tipp: (_, stufe) => jetzt.current.aendere((alt) => ({ tipps: Math.max(alt.tipps, stufe) })),
          versuch: () => jetzt.current.aendere((alt) => ({ versuche: alt.versuche + 1 })),
          geschafft: (_, { vorhersage }) => jetzt.current.aendere((alt) => ({ geschafft: true, versuche: alt.versuche + 1, verstanden: vorhersage })),
          weiter: () => jetzt.current.oeffne(jetzt.current.folge ?? undefined),
        },
      })}
    />
  );
}
