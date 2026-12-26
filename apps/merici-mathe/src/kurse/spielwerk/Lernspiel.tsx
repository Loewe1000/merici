// Level der Lernspiele: Aufgabe, Prüfung und Rückmeldung bringt das Spiel selbst mit; hier werden Level und Stand verbunden.
import { useEffect, useRef, useState } from "react";
import { profil } from "@schule/kern/src/shared/profil";
import { meldeStelle, type LevelAnsichtProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { kursStand } from "@schule/kurse/src/ui/kinderkurs/speicher";
import { Halle } from "../term-transporter/Halle";
import { lernspielLevel } from "./spiele";
import type { Optionen, Spiel } from "./typen";

type Modul = { starteSpiel(element: HTMLElement, optionen: Optionen): Promise<Spiel> };
const LADE: Readonly<Record<string, () => Promise<Modul>>> = {
  inselkanone: () => import("../inselkanone/spiel/index.js"),
  zirkusfaehre: () => import("../zirkusfaehre/spiel/index.js"),
  rechenaufzug: () => import("../rechenaufzug/spiel/index.js"),
  schachtelfabrik: () => import("../schachtelfabrik/spiel/index.js"),
  "fuenf-netze": () => import("../fuenf-netze/spiel/index.js"),
  schaeferjahr: () => import("../schaeferjahr/spiel/index.js"),
  containerflut: () => import("../containerflut/spiel/index.js"),
  monsterkueche: () => import("../monsterkueche/spiel/index.js"),
  blasenhoehle: () => import("../blasenhoehle/spiel/index.js"),
  flohsprung: () => import("../flohsprung/spiel/index.js"),
  randvoll: () => import("../randvoll/spiel/index.js"),
  fledermausnacht: () => import("../fledermausnacht/spiel/index.js"),
  gartenregen: () => import("../gartenregen/spiel/index.js"),
  "riese-zwerg": () => import("../riese-zwerg/spiel/index.js"),
  "klecks-und-falz": () => import("../klecks-und-falz/spiel/index.js"),
  "voller-kreis": () => import("../voller-kreis/spiel/index.js"),
  schleusenmeister: () => import("../schleusenmeister/spiel/index.js"),
  "kobold-am-tor": () => import("../kobold-am-tor/spiel/index.js"),
  ballonfahrt: () => import("../ballonfahrt/spiel/index.js"),
  feuersuppe: () => import("../feuersuppe/spiel/index.js"),
  affenbruecke: () => import("../affenbruecke/spiel/index.js"),
  leuchtturmfahrt: () => import("../leuchtturmfahrt/spiel/index.js"),
  froschtreffen: () => import("../froschtreffen/spiel/index.js"),
  "x-sprung": () => import("../x-sprung/spiel/index.js"),
  fliesenraeuber: () => import("../fliesenraeuber/spiel/index.js"),
  kristallfeld: () => import("../kristallfeld/spiel/index.js"),
  monsterlift: () => import("../monsterlift/spiel/index.js"),
  weichenwerk: () => import("../weichenwerk/spiel/index.js"),
  schleimquadrate: () => import("../schleimquadrate/spiel/index.js"),
  "maulwurf-domino": () => import("../maulwurf-domino/spiel/index.js"),
  strandduell: () => import("../strandduell/spiel/index.js"),
  kaesezoll: () => import("../kaesezoll/spiel/index.js"),
  turmsabotage: () => import("../turmsabotage/spiel/index.js"),
  klecksrad: () => import("../klecksrad/spiel/index.js"),
  hubwerk: () => import("../hubwerk/spiel/index.js"),
  "domino-brueche": () => import("../domino-brueche/spiel/index.js"),
  "domino-minuszahlen": () => import("../domino-minuszahlen/spiel/index.js"),
  "domino-terme": () => import("../domino-terme/spiel/index.js"),
  "domino-potenzen": () => import("../domino-potenzen/spiel/index.js"),
};
/** Sammelhefte und Rekorde bleiben auf dem Gerät */
const speicher = (spiel: string): NonNullable<Optionen["speicher"]> => {
  const ort = `${profil.storage.dot}.${spiel}.heft`;
  return {
    lies: () => { try { return JSON.parse(localStorage.getItem(ort) ?? "{}") as Record<string, unknown>; } catch { return {}; } },
    schreib: (daten) => { try { localStorage.setItem(ort, JSON.stringify(daten)); } catch { /* gilt dann nur bis zum Schließen */ } },
  };
};

export function Lernspiel(props: LevelAnsichtProps) {
  const [spiel, setSpiel] = useState<Spiel | null>(null);
  // Das Spiel überlebt den Levelwechsel; seine Meldungen meinen immer das Level, das gerade offen ist
  const jetzt = useRef(props);
  jetzt.current = props;
  const id = props.kurs.id;

  useEffect(() => {
    const { kurs, levelId, folge } = jetzt.current;
    const alle = kurs.kapitel.flatMap((k) => k.level);
    const stand = kursStand();
    spiel?.starte(lernspielLevel(levelId)!, {
      nummer: alle.findIndex((l) => l.id === levelId) + 1,
      letztes: folge === null,
      erklaeren: !alle.some((l) => { const s = stand.get(l.id); return s && (s.geschafft || s.versuche > 0); }),
    });
  }, [spiel, props.levelId]);

  return (
    <Halle<Spiel>
      key={id}
      name={id}
      zurueckText="Zurück zum Kurs"
      zurueck={() => props.oeffne()}
      stelle={meldeStelle(props.kurs, props.levelId)}
      person={props.person}
      onSpiel={setSpiel}
      starte={async (element, rahmen) => (await LADE[id]!()).starteSpiel(element, {
        ...rahmen,
        speicher: speicher(id),
        einstellungen: jetzt.current.einstellungen,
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
