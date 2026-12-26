// Level der Murmelbahn-Kurse: Aufgabe, Prüfung und Rückmeldung bringt das Spiel selbst mit; hier werden Level und Stand verbunden.
import { useEffect, useRef, useState } from "react";
import { meldeStelle, type LevelAnsichtProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { kursStand } from "@schule/kurse/src/ui/kinderkurs/speicher";
import { bahnVon } from "../kurse";
import { Halle } from "../term-transporter/Halle";
import { starteSpiel, type Spiel } from "./spiel/index.js";

export function Murmelbahn(props: LevelAnsichtProps) {
  const [spiel, setSpiel] = useState<Spiel | null>(null);
  // Das Spiel überlebt den Levelwechsel; seine Meldungen meinen immer das Level, das gerade offen ist
  const jetzt = useRef(props);
  jetzt.current = props;

  useEffect(() => {
    const { kurs, levelId, folge } = jetzt.current;
    spiel?.starte(bahnVon(levelId), {
      nummer: kurs.kapitel.flatMap((k) => k.level).findIndex((l) => l.id === levelId) + 1,
      letztes: folge === null,
      // Einführung nur, wer noch nie eine Murmel hat rollen lassen, egal in welchem der Kurse
      erklaeren: ![...kursStand()].some(([id, stand]) => id.startsWith("murmel-") && (stand.geschafft || stand.versuche > 0)),
    });
  }, [spiel, props.levelId]);

  return (
    <Halle<Spiel>
      name="murmelbahn"
      zurueckText="Zurück zum Kurs"
      zurueck={() => props.oeffne()}
      stelle={meldeStelle(props.kurs, props.levelId)}
      person={props.person}
      onSpiel={setSpiel}
      starte={(element, rahmen) => starteSpiel(element, {
        ...rahmen,
        melde: {
          tipp: (stufe = 1) => jetzt.current.aendere((alt) => ({ tipps: Math.max(alt.tipps, Math.min(3, stufe)) })),
          versuch: () => jetzt.current.aendere((alt) => ({ versuche: alt.versuche + 1 })),
          geschafft: () => jetzt.current.aendere((alt) => ({ geschafft: true, versuche: alt.versuche + 1 })),
          weiter: () => jetzt.current.oeffne(jetzt.current.folge ?? undefined),
        },
      })}
    />
  );
}
