// Eine Partie eines Zugspiels: gegen die App oder an zwei Geräten. Rahmen und Ergebniskarte kommen von außen.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { SPIELE } from "@schule/kern/src/spiele";
import type { GegnerStufe, Sitz } from "@schule/kern/src/spiele/types";
import { Finale } from "@schule/kern/src/ui/spiele/gefuehl/Finale";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { useAppPartie, useRaumPartie, type Partie } from "@schule/kern/src/ui/spiele/partie";
import { BRETTER } from "@schule/kern/src/ui/spiele/registry";
import type { RaumSicht } from "@schule/kern/src/ui/spiele/spiele-api";

/** „So geht’s“ eines Zugspiels: Satz der Variante, Siegregel und Bedienung */
export function VarianteAnleitung({ spiel, variante }: { spiel: string; variante: string }) {
  const v = SPIELE[spiel]?.varianten.find((x) => x.id === variante);
  return <>{[v?.kurz, v?.ziel, v?.anleitung].filter(Boolean).map((text) => <p key={text}>{text}</p>)}</>;
}

function Brett({ spiel, partie }: { spiel: string; partie: Partie<unknown, unknown> }) {
  const { melde } = useGefuehl();
  const gewonnen = partie.sieger === partie.sitz;
  useEffect(() => { if (gewonnen) melde("sieg"); }, [gewonnen, melde]);
  const B = BRETTER[spiel];
  return B ? <B partie={partie} /> : <p className="calm-note">Dieses Spiel gibt es gerade nicht.</p>;
}

export function AppPartie({ spiel, variante, stufe, beginnt, onEnde, vorher }: {
  spiel: string; variante: string; stufe: GegnerStufe; beginnt: Sitz;
  onEnde(gewonnen: boolean): void;
  /** steht da, bis das Kind zum ersten Mal zieht */
  vorher: ReactNode;
}) {
  const partie = useAppPartie<unknown, unknown>(spiel, variante, stufe, beginnt, onEnde);
  const [gezogen, setGezogen] = useState(false);
  const { zug: ziehe } = partie;
  const zug = useCallback(async (z: unknown) => {
    const fehler = await ziehe(z);
    if (!fehler) setGezogen(true);
    return fehler;
  }, [ziehe]);
  return <>{!gezogen && vorher}<Brett spiel={spiel} partie={{ ...partie, zug }} /></>;
}

export function RaumPartie({ raum, verlasse }: { raum: RaumSicht; verlasse(): void }) {
  const partie = useRaumPartie<unknown, unknown>(raum);
  const { gegner, sieger, verlassen, raum: { partie: nummer, nochmal: [ich, du] } } = partie;
  const [fehler, setFehler] = useState<string | null>(null);
  const gewonnen = sieger === partie.sitz;
  const meldung = partie.stoerung ?? (partie.verlassen && partie.sieger === null ? `${partie.gegner} hat das Spiel verlassen.` : null);
  // Störung oder „verlassen“ ersetzt die Statuszeile des Bretts (immer genau eine Statuszeile, spiele.css: .spiel-gestoert)
  return (
    <div className={"spiel-raum" + (meldung ? " spiel-gestoert" : "")}>
      {meldung && <p className={"spiel-status spiel-raum-meldung " + (partie.stoerung ? "falsch" : "info")} role="status">{meldung}</p>}
      <Brett key={nummer} spiel={raum.spiel} partie={partie} />
      {sieger !== null && (
        <Finale key={`ende-${nummer}`} geschafft={gewonnen} titel={gewonnen ? "Du hast gewonnen!" : `${gegner} hat gewonnen.`}
          hinweis={verlassen ? `${gegner} hat das Spiel verlassen.` : fehler ?? (ich ? `Warte auf ${gegner} …` : du ? `${gegner} möchte nochmal spielen.` : "Beim nächsten Mal fängt die andere Seite an.")}
          knoepfe={<>
            {!verlassen && <button type="button" className="button primary" disabled={ich} onClick={() => void partie.nochmal().then(setFehler)}>Nochmal</button>}
            <button type="button" className={"button" + (verlassen ? " primary" : "")} onClick={verlasse}>Spiel verlassen</button>
          </>} />
      )}
    </div>
  );
}
