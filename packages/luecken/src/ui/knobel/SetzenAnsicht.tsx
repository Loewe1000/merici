// Ansicht der Brettart „setzen“: Tippen setzt den nächsten Punkt, Ziehen verschiebt ihn, Antippen wählt ihn (dann die neue Stelle antippen oder
// wegnehmen). Was die Punkte bedeuten und was nach „Prüfen“ passiert, zeichnen die Bilder in SetzenBilder.tsx.
import { useEffect, useState } from "react";
import { gleicherPunkt, type Erlaubt, type Punkt } from "../../content/knobel";
import { darfHin, gesetzt, stellenName, type SetzenBrett, type SetzenStand } from "../../content/knobel/art-setzen";
import { Ebene, Gitter } from "./Ebene";
import { FUSS, MitFuss, useHinweis } from "./EbenenTeile";
import { useAblauf, useLage } from "./lage";
import { Achsen, BlasenBild, BrunnenBild, SeileBild, ZwillingBild } from "./SetzenBilder";
import type { BrettProps } from "./typen";
import "./setzen.css";

const BILD = { zwilling: ZwillingBild, brunnen: BrunnenBild, seile: SeileBild, blasen: BlasenBild };
/** meldet nach außen, welcher Punkt auf der Ebene gewählt ist */
function Melde({ was, an }: { was: string | null; an: (was: string | null) => void }) { useEffect(() => { an(was); }, [was, an]); return null; }

export default function SetzenAnsicht({ brett, stand, onStand }: BrettProps<SetzenBrett>) {
  const { setze, stellen, gesucht } = brett, flaeche = { xMin: 0, xMax: brett.xMax, yMin: 0, yMax: brett.yMax, rand: 0.74 }, punkte = stand.punkte, stelle = JSON.stringify(punkte), spielt = !!onStand;
  const t = useAblauf(), { ablauf } = useLage(), [hinweis, sag] = useHinweis(stelle), [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [eins, viele] = brett.wort ?? ["Punkt", "Punkte"], Bild = BILD[brett.zeigt];
  const gib = (neu: (Punkt | null)[], mit?: boolean) => onStand?.({ art: "setzen", punkte: neu as SetzenStand["punkte"] }, mit);
  const besetzt = (p: Punkt, ausser = -1) => punkte.some((q, i) => i !== ausser && gleicherPunkt(p, q));
  const erlaubt = (i?: number): Erlaubt => stellen ?? { gitter: 1, ausser: (p) => !darfHin(brett, p, i) || besetzt(p, i) };
  const voll = `Es ${brett.zeigt === "brunnen" ? "stehen" : "sind"} schon ${gesetzt(brett, stand).length} ${viele}.`;

  const tippe = (p: Punkt) => {
    if (stellen) {
      if (besetzt(p)) gib(punkte.filter((q) => !gleicherPunkt(p, q)));
      else if (punkte.length >= (gesucht ?? 8)) sag(`${voll} Tippe einen an, dann ist er weg.`);
      else gib([...punkte, p]);
      return;
    }
    if (setze) {
      const kann = setze.flatMap((_, i) => (darfHin(brett, p, i) ? [i] : [])), i = kann.find((k) => !punkte[k]) ?? (kann.length === 1 ? kann[0] : -1);
      if (i < 0) sag("Beide stehen schon. Ziehe einen Punkt an die neue Stelle."); else gib(punkte.map((q, k) => (k === i ? p : q)));
      return;
    }
    if (gesucht === 1) gib([p]);
    else if (punkte.length >= (gesucht ?? 8)) sag(`${voll} Ziehe einen an die neue Stelle.`);
    else gib([...punkte, p]);
  };
  const naechster = setze?.findIndex((_, i) => !punkte[i]) ?? -1, gw = gewaehlt !== null && punkte[Number(gewaehlt)] ? Number(gewaehlt) : null, wer = (i: number) => setze?.[i].name ?? (viele === eins ? `der ${eins}` : `die ${eins}`);
  const wort = gw !== null ? <>{setze ? `${wer(gw)} gewählt.` : ""} Tippe auf die neue Stelle.</>
    : naechster >= 0 ? `Setze ${setze![naechster].name}.` : setze?.length === 1 ? `${setze[0].name} ziehen oder die neue Stelle antippen.` : stellen ? "Noch einmal antippen nimmt weg." : setze || (gesucht && punkte.length === gesucht) ? "Ziehen verschiebt." : null;
  const zaehlt = !setze && gesucht !== undefined && gesucht > 1 && gw === null && punkte.length < gesucht;
  return (
    <MitFuss
      klasse={`knb-setzen ${brett.zeigt}`} spielt={spielt} hinweis={hinweis} noch={zaehlt ? gesucht - punkte.length : undefined} von={gesucht} wort={[eins, viele]}
      mehr={zaehlt ? undefined : <><p className="knb-noch">{wort ?? (punkte.length ? `${punkte.length} ${punkte.length === 1 ? eins : viele} gesetzt.` : `Setze ${gesucht === 1 ? "die" : "eine"} ${eins}.`)}</p>{gw !== null && !setze && <button type="button" className="knb-wegknopf" onClick={() => gib(punkte.filter((_, i) => i !== gw))}>Wegnehmen</button>}</>}
      feld={
        <Ebene
          klasse="knb-setzfeld" flaeche={flaeche} erlaubt={erlaubt()} spielt={spielt} fuss={FUSS} zeigeGriffe={false} sag={(p) => { const i = stellen?.findIndex((q) => gleicherPunkt(p, q)) ?? -1; return i >= 0 ? `Stelle ${stellenName(i)}${besetzt(p) ? ", gewählt" : ""}` : `${p[0]} | ${p[1]}`; }}
          griffe={stellen ? [] : punkte.flatMap((p, i) => (p ? [{ id: String(i), bei: p, name: setze?.[i].name ?? `${eins} ${i + 1}`, erlaubt: erlaubt(i) }] : []))}
          name={`Gitter mit x von 0 bis ${brett.xMax} und y von 0 bis ${brett.yMax}. ${punkte.some(Boolean) ? `Gesetzt: ${punkte.flatMap((p, i) => (p ? [`${setze?.[i].name ?? (stellen ? stellenName(stellen.findIndex((q) => gleicherPunkt(p, q))) : "")} ${p[0]} | ${p[1]}`] : [])).join(", ")}.` : "Noch nichts gesetzt."}`}
          onTipp={tippe} onGriff={(id, nach, mit) => { if (!besetzt(nach, Number(id))) gib(punkte.map((q, i) => (i === Number(id) ? nach : q)), mit); }}
        >
          {({ px, gewaehlt: g, zieht }) => (
            <>
              <Melde was={g} an={setGewaehlt} />
              {brett.zeigt !== "brunnen" && <Gitter flaeche={flaeche} />}
              <Bild brett={brett} stand={stand} px={px} t={t} ok={ablauf?.status === "ok"} gewaehlt={g ?? zieht} />
              {brett.zeigt === "brunnen" && !stellen && <Gitter flaeche={flaeche} punkte />}
              {!stellen && <Achsen xMax={brett.xMax} yMax={brett.yMax} px={px} />}
            </>
          )}
        </Ebene>
      }
    />
  );
}
