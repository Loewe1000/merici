// Level des Kurses „Term-Transporter“: Das Spiel (Ordner spiel, in sich geschlossen, läuft in einem Shadow DOM) füllt den Schirm.
// Aufgabe, Prüfung und Rückmeldung bringt es selbst mit; hier werden Level und Stand verbunden.
import { useEffect, useRef, useState } from "react";
import { profil } from "@schule/kern/src/shared/profil";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import type { LevelAnsichtProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { spielLevel } from "../kurse";
import { starteSpiel, type Spiel } from "./spiel/index.js";
import "./term-transporter.css";

const TON = `${profil.storage.dot}.term-transporter.stumm`;
const istStumm = () => { try { return localStorage.getItem(TON) === "1"; } catch { return false; } };
const merkeStumm = (stumm: boolean) => { try { localStorage.setItem(TON, stumm ? "1" : "0"); } catch { /* gilt dann nur bis zum Schließen */ } };

export function TermTransporter(props: LevelAnsichtProps) {
  const platz = useRef<HTMLDivElement>(null);
  const [spiel, setSpiel] = useState<Spiel | null>(null);
  const [fehler, setFehler] = useState(false);
  const [anlauf, setAnlauf] = useState(0);
  // Das Spiel überlebt den Levelwechsel; seine Meldungen meinen immer das Level, das gerade offen ist
  const jetzt = useRef(props);
  jetzt.current = props;

  useEffect(() => {
    let weg = false;
    let laeuft: Spiel | null = null;
    // eigenes Element je Start: React setzt Effekte im Entwicklungsmodus doppelt ein, ein Shadow DOM lässt sich nicht abnehmen
    const halle = document.createElement("div");
    platz.current!.append(halle);
    starteSpiel(halle, {
      hinaus: { zeichen: "zurueck", text: "Zurück zum Kurs", tu: () => jetzt.current.oeffne() },
      stumm: istStumm(),
      ton: merkeStumm,
      melde: {
        tipp: () => jetzt.current.aendere(() => ({ tipps: 1 })),
        versuch: () => jetzt.current.aendere((alt) => ({ versuche: alt.versuche + 1 })),
        geschafft: (_, { vorhersage }) => jetzt.current.aendere((alt) => ({ geschafft: true, versuche: alt.versuche + 1, verstanden: vorhersage })),
        weiter: () => jetzt.current.oeffne(jetzt.current.folge ?? undefined),
      },
    }).then((s) => {
      if (weg) s.beende();
      else { laeuft = s; setSpiel(s); }
    }, (e: unknown) => { console.error(e); if (!weg) setFehler(true); });
    return () => { weg = true; laeuft?.beende(); setSpiel(null); halle.remove(); };
  }, [anlauf]);

  useEffect(() => { spiel?.starte(spielLevel(props.levelId)); }, [spiel, props.levelId]);

  return (
    <main className="term-transporter">
      <div ref={platz} className="term-transporter-halle" />
      {!spiel && !fehler && <Loading />}
      {fehler && (
        <>
          <ErrorBox message="Das Level konnte nicht geladen werden." onRetry={() => { setFehler(false); setAnlauf((n) => n + 1); }} />
          <button type="button" className="button secondary" onClick={() => props.oeffne()}>Zurück zum Kurs</button>
        </>
      )}
    </main>
  );
}
