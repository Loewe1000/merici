// Spiel „Potenz-Duell“ (Klasse 10, Kapitel 2): Karten mit Potenzen ausrechnen, vergleichen und klug ausspielen. Logik: ../potenzduell.ts.
import { useMemo, useRef, useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { RichText } from "../../ui/content/richText";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden } from "./runden";
import { RUNDEN_DUELL, SIEGE, haetteKleinereGereicht, neuesDuell, schlaegt, type Karte } from "../potenzduell";
import "./spiele-mathe.css";
import "./potenzduell.css";

interface Gespielt { kind: number; app: number }

/** „$6^2 = 36$“ für die Rückmeldung nach der Runde */
const wert = (k: Karte) => `$${k.tex} = ${k.text.replace(",", "{,}")}$`;
const Formel = ({ k }: { k: Karte }) => <RichText text={`$${k.tex}$`} />;

export function PotenzDuell({ stufe, onFertig }: SoloProps) {
  const duell = useMemo(() => neuesDuell(stufe, Math.random), [stufe]);
  // Herzen = Fehlgriffe beim Ordnen. Eine Runde abzugeben ist kein Fehler (oft ist es klug), sie zählt nur für die App.
  // Die Runden zählt das Duell selbst (Ende schon bei 5 Siegen), darum wird `runde` im RundenKopf unten überschrieben.
  // Bilanz für die Schlusskarte: Das Gerüst kennt die Duell-Runden nicht. Gewonnen zeigt „gewonnene/gespielte Runden“.
  // Verloren geben wir keine mit, sonst stünde dort „Runde 1“ und „Fehler 0“. Warum es vorbei ist, sagt dann das Ziel.
  const stand = useRef({ siege: 0, gespielt: 0 });
  const r = useRunden({
    runden: RUNDEN_DUELL, fehler: RUNDEN_DUELL - SIEGE,
    onFertig: (geschafft, b) => onFertig(geschafft, geschafft && b ? { ...b, runden: stand.current.gespielt, geschafft: stand.current.siege } : undefined),
  });
  const [gespielt, setGespielt] = useState<Gespielt[]>([]);
  const [wartet, setWartet] = useState(false);
  const [ordnung, setOrdnung] = useState<number[]>([]);
  const [fehlgriffe, setFehlgriffe] = useState(0);
  const ordnen = ordnung.length < duell.kind.length;

  const runde = gespielt.length;
  const siege = gespielt.filter((g) => schlaegt(duell.kind[g.kind], duell.app[g.app])).length;
  const benutzt = new Set(gespielt.map((g) => g.kind));
  const appIdx = duell.reihenfolge[Math.min(wartet ? runde - 1 : runde, RUNDEN_DUELL - 1)];
  const appKarte = duell.app[appIdx];
  const letzte = gespielt[gespielt.length - 1];
  const gesperrt = wartet || r.vorbei;

  const sortiere = (i: number) => {
    if (r.vorbei || ordnung.includes(i)) return;
    const uebrig = duell.kind.map((k, j) => ({ k, j })).filter(({ j }) => !ordnung.includes(j));
    const kleinste = uebrig.reduce((m, x) => (x.k.wert < m.k.wert ? x : m));
    if (kleinste.j === i) {
      const neu = [...ordnung, i];
      setOrdnung(neu);
      if (neu.length === duell.kind.length) r.gut("Alle Karten geordnet und sortiert. Die App legt zuerst.");
      else r.info("");
    } else {
      const f = fehlgriffe + 1;
      setFehlgriffe(f);
      // der erste Fehlgriff ist frei, jeder weitere kostet ein Herz
      if (f === 1) r.info("Das ist nicht die kleinste Karte. Der nächste Fehlgriff kostet ein Herz.");
      else if (r.fehler + 1 > r.fehlerMax) r.falsch("Zu oft daneben getippt. Duell verloren.");
      else r.falsch("Wieder nicht die kleinste. Das kostet ein Herz.");
    }
  };

  const spiele = (i: number) => {
    if (ordnen || gesperrt || benutzt.has(i)) return;
    const meine = duell.kind[i];
    const gewinn = schlaegt(meine, appKarte);
    const neu = [...gespielt, { kind: i, app: appIdx }];
    setGespielt(neu);
    setWartet(true);
    const rest = duell.kind.filter((_, j) => !benutzt.has(j));
    const s = neu.filter((g) => schlaegt(duell.kind[g.kind], duell.app[g.app])).length;
    stand.current = { siege: s, gespielt: neu.length };
    if (gewinn) {
      let text = `Runde gewonnen. ${wert(meine)} ist größer als ${wert(appKarte)}.`;
      if (s < SIEGE && haetteKleinereGereicht(rest, meine, appKarte)) text += " Eine kleinere Karte hätte gereicht.";
      if (s >= SIEGE) { r.gut(text + " Duell gewonnen!"); r.beenden(true); }
      else r.gut(text);
    } else {
      const text = `Diese Runde geht an die App. ${wert(appKarte)} ist größer als ${wert(meine)}.`;
      // nach drei abgegebenen Runden sind fünf Siege nicht mehr möglich
      if (neu.length - s > RUNDEN_DUELL - SIEGE) { r.daneben(`${text} Die App hat ${neu.length - s} Runden. Du kannst keine ${SIEGE} mehr holen.`); r.beenden(false); }
      else r.info(text);
    }
  };

  // leere Meldung: useRunden hat (noch) kein Leeren, darum ein leerer Hinweis
  const weiter = () => { setWartet(false); r.info(""); };

  return (
    <div className="pd">
      <RundenKopf r={{ ...r, runden: ordnen ? 1 : RUNDEN_DUELL, runde: Math.max(0, Math.min(wartet ? runde - 1 : runde, RUNDEN_DUELL - 1)) }} />
      <Auftrag kennzahl={<>Du <strong>{siege}</strong> : <strong>{runde - siege}</strong> App</>}>
        {ordnen ? "Tippe deine Karten an, von der kleinsten zur größten." : `Hol ${SIEGE} Runden. Lege eine größere Karte oder gib die Runde mit einer kleinen ab.`}
      </Auftrag>
      <Rueckmeldung r={r} />

      <div className="pd-tisch">
        <div className="pd-platz app">
          <span className="pd-etikett">Die App legt</span>
          <div className="pd-karte gross" aria-label="Karte der App"><Formel k={appKarte} /></div>
        </div>
        <div className="pd-platz">
          <span className="pd-etikett">Du legst</span>
          <div className={"pd-karte gross" + (wartet && letzte ? (schlaegt(duell.kind[letzte.kind], duell.app[letzte.app]) ? " gewonnen" : " verloren") : " leer")}>
            {wartet && letzte ? <Formel k={duell.kind[letzte.kind]} /> : <span aria-hidden="true">?</span>}
          </div>
        </div>
      </div>

      <div className="pd-reihe" aria-label="Karten der App">
        <span className="pd-etikett">App</span>
        {duell.app.map((k, i) => {
          const g = gespielt.find((x) => x.app === i);
          return <div key={i} className={"pd-karte klein" + (g ? " weg" : "")}><Formel k={k} /></div>;
        })}
      </div>

      <div className="pd-reihe" role="group" aria-label="Deine Karten">
        <span className="pd-etikett">Du</span>
        {(ordnen ? duell.kind.map((_, i) => i) : ordnung).map((i, pos) => {
          const k = duell.kind[i];
          const gesetzt = ordnen && ordnung.includes(i);
          return (
            <button
              key={i} type="button" className={"pd-karte hand" + (gesetzt ? " geordnet" : "")}
              disabled={ordnen ? gesetzt || r.vorbei : gesperrt || benutzt.has(i)}
              onClick={() => (ordnen ? sortiere(i) : spiele(i))}
              aria-label={ordnen ? `Karte ${i + 1} einsortieren` : `Karte ${pos + 1} ausspielen`}
            >
              <Formel k={k} />
              {gesetzt && <span className="pd-nr" aria-hidden="true">{ordnung.indexOf(i) + 1}</span>}
            </button>
          );
        })}
      </div>

      {wartet && !r.vorbei && (
        <Knopfleiste>
          <button type="button" className="button primary" onClick={weiter}>Nächste Runde</button>
        </Knopfleiste>
      )}
    </div>
  );
}
