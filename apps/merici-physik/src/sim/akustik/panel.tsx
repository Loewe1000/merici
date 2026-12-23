// Anzeigen zum Schall-Versuch: Schirm des Oszilloskops mit hörbarem Ton, Frequenzanalyse, Schallpegelmesser und Kurzzeitmesser.
import { useMemo, useState } from "react";
import { Zap } from "lucide-react";
import { DigitalAnzeige } from "../ui/DigitalAnzeige";
import type { Reihe } from "../ui/Kurvenbild";
import type { PanelProps } from "../ui/panelTyp";
import { TonKnopf } from "../ui/Ton";
import { useVorhersage } from "../ui/vorhersage";
import { anzeigeText } from "../kern/geraete";
import { MEDIEN, VORLAGEN, ausKennung, grundfrequenz, kennung, laufzeit, normalisiere, pegel, schirm, spektrum, vorlage, ZAEHLER, type AkustikZustand } from "./physik";
import { Schirm, SpektrumBild } from "./schirm";

const de = (v: number) => String(v).replace(".", ",");

export default function AkustikPanel({ zustand, onAendern }: PanelProps) {
  const z = normalisiere(zustand);
  const vorher = useVorhersage();
  return (
    <div className="sim-panel" aria-label="Anzeigen zum Schall">
      {z.versuch === 1 ? <Zaehler z={z} vorher={vorher} onAendern={onAendern} /> : <Oszi z={z} />}
    </div>
  );
}

const balkenText = (linien: readonly (readonly [number, number])[]): string =>
  linien.length <= 8 ? `${linien.length === 1 ? "Ein Balken bei" : "Balken bei"} ${linien.map(([f]) => f).join(", ")} Hz. Nach oben: die Stärke.` : "Sehr viele Balken: rechts die Frequenz, nach oben die Stärke.";

function Oszi({ z }: { z: AkustikZustand }) {
  const [analyse, setAnalyse] = useState(false);
  const punkte = useMemo(() => schirm(z), [z.quelle, z.gabel, z.anschlag, z.f, z.u, z.tb, z.vd]); // eslint-disable-line react-hooks/exhaustive-deps
  const reihen: Reihe[] = [
    ...(z.ziel ? [{ name: "Vorlage", farbe: "#ffb347", art: "gestrichelt" as const, punkte: vorlage(z) }] : []),
    { name: "Signal", farbe: "#6dff9e", punkte, dicke: 2.2 },
  ];
  const f = grundfrequenz(z);
  const balken = z.spektrum === 1 && analyse;
  return (
    <section className="sp-karte" aria-labelledby="ak-schirm">
      <h3 id="ak-schirm">Oszilloskop</h3>
      {z.spektrum === 1 && (
        <div className="sp-knoepfe" role="group" aria-label="Bild wählen">
          <button type="button" className={"sp-knopf" + (balken ? "" : " gewaehlt")} aria-pressed={!balken} onClick={() => setAnalyse(false)}>Schwingungsbild</button>
          <button type="button" className={"sp-knopf" + (balken ? " gewaehlt" : "")} aria-pressed={balken} onClick={() => setAnalyse(true)}>Frequenzanalyse</button>
        </div>
      )}
      {balken ? <SpektrumBild linien={spektrum(z)} />
        : <Schirm reihen={reihen} titel={`Oszilloskop: Spannung am Mikrofon über der Zeit, ${de(z.tb)} Millisekunden und ${de(z.vd)} Volt je Kästchen.`} />}
      <p style={{ flex: "none", fontSize: ".9rem", margin: "2px 0" }}>
        {balken ? balkenText(spektrum(z)) : `1 Kästchen: ${de(z.tb)} ms nach rechts, ${de(z.vd)} V nach oben.`}
        {!balken && z.ziel === 1 && " Gestrichelt: die Vorlage."}
        {!balken && z.ziel === 2 && ` Gestrichelt: der Grundton mit ${VORLAGEN[1].f} Hz.`}
        {z.pegel === 1 && <span style={{ fontSize: "1.1rem" }}> Schallpegelmesser: <b>{Math.round(pegel(z))} dB</b></span>}
      </p>
      {/* nebeneinander, damit dem Schirm im Hochformat Höhe bleibt */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 18px", flex: "none" }}>
        {z.ziel === 2 && <TonKnopf frequenz={VORLAGEN[1].f} name="Grundton" />}
        {f ? <TonKnopf frequenz={f} form={z.quelle === 2 ? "triangle" : z.quelle === 3 ? "sawtooth" : "sine"} name={z.ziel === 2 ? "Dein Ton" : "Ton"} />
          : <p style={{ fontSize: ".85rem", margin: 0 }}>Dieses Geräusch kannst du hier nur sehen.</p>}
      </div>
    </section>
  );
}

const einstellung = (z: AkustikZustand) => `${z.s.toFixed(2).replace(".", ",")} m, ${MEDIEN[z.medium]}${z.medium === 0 ? ` mit ${z.temp} °C` : ""}`;

function Zaehler({ z, vorher, onAendern }: { z: AkustikZustand; vorher: boolean; onAendern: PanelProps["onAendern"] }) {
  const gilt = z.gemessen === kennung(z);
  const schlagen = () => {
    const lauf = z.lauf + 1;
    // die vorige Einstellung zum Vergleichen merken
    if (z.gemessen && z.gemessen !== kennung(z)) { onAendern("alt", z.gemessen); onAendern("altlauf", z.lauf); }
    onAendern("lauf", lauf);
    onAendern("gemessen", kennung(z));
  };
  // die letzten Messungen mit anderer Einstellung, die neueste zuerst
  const frueher = [[z.gemessen, z.lauf], [z.alt, z.altlauf]].filter(([k], i) => k && k !== kennung(z) && !(i === 1 && k === z.gemessen));
  return (
    <section className="sp-karte" aria-labelledby="ak-zaehler">
      <h3 id="ak-zaehler">Kurzzeitmesser</h3>
      <DigitalAnzeige name="Laufzeit zwischen Mikrofon 1 und 2" wert={gilt ? anzeigeText(laufzeit(z), ZAEHLER.aufloesung, 1000) : null} einheit="ms" />
      <div className="sp-knoepfe">
        <button type="button" className="sp-knopf" onClick={schlagen} disabled={vorher} style={{ minWidth: 180, minHeight: 56 }}>
          <Zap size={20} aria-hidden="true" /> {["Klappe schlagen", "Stab anschlagen", "Stange anschlagen"][z.medium]}
        </button>
      </div>
      <p style={{ flex: "none", fontSize: ".9rem", margin: "2px 0" }}>
        Jetzt: {einstellung(z)}
      </p>
      {frueher.map(([k, l]) => { const a = ausKennung(k!, l!); return (
        <p key={k} style={{ flex: "none", fontSize: ".9rem", margin: "2px 0" }}>Davor: {einstellung(a)}: <b>{anzeigeText(laufzeit(a), ZAEHLER.aufloesung, 1000)} ms</b></p>
      ); })}
    </section>
  );
}
