import { useEffect, useRef, useState } from "react";
import type { NetzSetup, NetzState } from "../../../course/universes/netz";
import { schilder } from "./netzOrte";
import { NetzSzene } from "./netzSzene";

const ART: Record<string, string> = { switch: "Switch", router: "Router", lernen: "lernender Switch", client: "Client, DNS-Server und Webserver", server: "Server mit Anfragen", senden: "Sender, Netz und Empfänger", empfangen: "Sender, Netz und Empfänger", ausgabe: "IP-Adressen", protokoll: "aktueller Eintrag des Protokolls" };

/** Das Diorama mit seinen Schildern. Ohne WebGL stehen dieselben Schilder als Karten da. */
export default function NetzBuehne({ setup, state, start, geschafft, speed, ausgabe, anteil, onBusy }: {
  setup: NetzSetup;
  state: NetzState;
  /** Vor dem ersten Befehl: ohne Fahrt hinstellen */
  start: boolean;
  geschafft: boolean;
  speed: number;
  ausgabe: unknown;
  /** Teil der Breite, den die Karten frei lassen */
  anteil: number;
  onBusy: (busy: boolean) => void;
}) {
  const flaeche = useRef<HTMLDivElement>(null);
  const schicht = useRef<HTMLDivElement>(null);
  const szene = useRef<NetzSzene | null>(null);
  const melde = useRef(onBusy);
  melde.current = onBusy;
  const [ohne3d, setOhne3d] = useState(false);
  useEffect(() => {
    if (!flaeche.current || !schicht.current) return undefined;
    const s = NetzSzene.baue(flaeche.current, schicht.current, setup, (busy) => melde.current(busy));
    setOhne3d(!s);
    szene.current = s;
    return () => {
      szene.current = null;
      s?.dispose();
    };
  }, [setup]);
  useEffect(() => {
    szene.current?.zeige(state, { sofort: start || !state.letzte, tempo: speed, ausgabe });
    // Das Tempo zählt erst für die nächste Fahrt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setup, state, start, ausgabe]);
  useEffect(() => { szene.current?.rahme(anteil); }, [setup, anteil]);
  useEffect(() => {
    if (geschafft) szene.current?.jubel();
  }, [geschafft]);

  const name = `Netzplan der Aufgabe: ${ART[setup.art] ?? setup.art}`;
  const letzte = state.letzte;
  return (
    <div className="netz-buehne">
      <div ref={flaeche} className="netz-flaeche" role="img" aria-label={name} hidden={ohne3d} />
      <div ref={schicht} className="netz-schilder" hidden={ohne3d} />
      {ohne3d ? (
        <div className="netz-ersatz" role="group" aria-label={name}>
          {schilder(setup, state, letzte, ausgabe).map((s) => (
            <div key={s.id} className="netz-schild ist-schild" data-marke={s.marke ?? ""}>
              {s.titel ? (
                <strong className="netz-schild__titel">
                  {s.nr ? <span className="netz-nr" data-nr={((s.nr - 1) % 5) + 1}>{s.nr}</span> : null}
                  {s.titel}
                </strong>
              ) : null}
              {[...(s.ip ? [s.ip] : []), ...(s.zeilen ?? [])].map((z) => <span key={z} className="netz-schild__zeile ist-fest">{z}</span>)}
            </div>
          ))}
          {letzte && setup.art !== "protokoll" ? <p className="netz-ersatz__text">Zuletzt unterwegs: {letzte.text}{letzte.text2 ? `, zurück kam: ${letzte.text2}` : ""}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
