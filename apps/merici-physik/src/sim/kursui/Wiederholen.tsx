// Wiederholen eines Kurses (#/kurs/<id>/wiederholen): aus den Kursdaten zusammengestellt, ohne Simulator und ohne three.js.
// Leitfrage und Antwort, je Kapitel Frage, Fazit, Merksätze, Formeln und Bilder, danach Fragen zum Selbsttest.
// Nichts davon wird gespeichert oder der Lehrkraft gemeldet, nichts zählt als Fortschritt (gelesen wird der Stand nur, um nichts vorwegzunehmen).
import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, Image as BildSymbol, RefreshCw, X } from "lucide-react";
import { useKursMelden, type MeldendePerson } from "@schule/kern/src/ui/useKursMelden";
import { RichText } from "../../ui/content/richText";
import { istErklaer, type ErklaerLevel, type KursKapitel } from "../kern/kurs";
import type { KursEintrag } from "../kurse";
import { Auswahl } from "./Auswahl";
import { Block } from "./ErklaerAnsicht";
import { frageRunde, kapitelGeschafft, kursGeschafft, wiederholFragen, type WiederholFrage } from "./rotfaden";
import type { KursStand } from "./fortschritt";
import { fortschrittSpeicher } from "./speicher";
import "./kursui.css";
import "./erklaer.css";

/** `kapitel`: nur die freigegebenen; `offen`: darf dieses Level jetzt geöffnet werden */
export function Wiederholen({ kurs, kapitel, offen, person }: { person: MeldendePerson; kurs: KursEintrag; kapitel: KursKapitel[]; offen: (levelId: string) => boolean }) {
  const [stand] = useState<KursStand>(() => fortschrittSpeicher().lesen(kurs.id));
  const beantwortet = kursGeschafft(kurs.kapitel, stand);
  const { oeffne: melde, dialog } = useKursMelden(person);
  const [alles, setAlles] = useState(false);
  const verdeckt = (!!kurs.antwort && !beantwortet) || kapitel.some((k) => !kapitelGeschafft(k, stand));
  return (
    <main className="page kurs-erklaer kurs-wiederholen">
      <nav className="erkl-nav" aria-label="Navigation">
        <a className="erkl-chip" href={`#/kurs/${kurs.id}`}><ChevronLeft size={18} aria-hidden="true" /> Kurs</a>
        <button type="button" className="erkl-chip erkl-melden" onClick={() => melde({ id: kurs.id, titel: kurs.titel, art: "kurs", stand: "Seite: Wiederholen" })}>Fehler melden</button>
      </nav>
      {dialog}
      <article className="erkl-seite">
        <header className="erkl-kopf">
          <p className="erkl-art"><RichText text={kurs.titel} /></p>
          <h1>Wiederholen</h1>
          {verdeckt && <button type="button" className="button secondary wdh-alles" aria-pressed={alles} onClick={() => setAlles(!alles)}>{alles ? "Wieder verdecken" : "Alles anzeigen"}</button>}
        </header>
        {kurs.leitfrage && <p className="kurs-leitfrage"><RichText text={kurs.leitfrage} /></p>}
        {kurs.antwort && (beantwortet
          ? <div className="kurs-antwort"><p><RichText text={kurs.antwort} /></p></div>
          : <Verdeckt alles={alles} hinweis="Du hast den Kurs noch nicht geschafft." knopf="Antwort trotzdem zeigen"><div className="kurs-antwort"><p><RichText text={kurs.antwort} /></p></div></Verdeckt>)}
        {kapitel.map((k) => {
          const inhalt = <Zusammenfassung kurs={kurs} kapitel={k} offen={offen} />;
          return (
            <section key={k.id} className="wdh-kapitel" aria-labelledby={`wdh-${k.id}`}>
              <div className="wdh-kapitel-kopf">
                <h2 id={`wdh-${k.id}`}>{k.titel}</h2>
                {k.niveau === "eA" && <span className="kurs-ea">erhöhtes Niveau</span>}
              </div>
              {k.frage && <p className="wdh-frage"><RichText text={k.frage} /></p>}
              {kapitelGeschafft(k, stand) ? inhalt : <Verdeckt alles={alles} hinweis="Dieses Kapitel hast du noch nicht geschafft." knopf="Trotzdem ansehen">{inhalt}</Verdeckt>}
            </section>
          );
        })}
        {kapitel.length === 0 && <p className="kurs-leer">Hier gibt es noch nichts zu wiederholen.</p>}
        <Selbsttest kurs={kurs} fragen={wiederholFragen(kapitel)} stand={stand} offen={offen} />
      </article>
    </main>
  );
}

/** Eingeklappter Inhalt, damit nichts vorweggenommen wird; wer will, klappt ihn auf */
function Verdeckt({ alles, hinweis, knopf, children }: { /** „Alles anzeigen“ ist an */ alles: boolean; hinweis: string; knopf: string; children: ReactNode }) {
  const [auf, setAuf] = useState(false);
  if (alles || auf) return <>{children}</>;
  return (
    <div className="wdh-verdeckt">
      <span>{hinweis}</span>
      <button type="button" className="button secondary" aria-expanded={false} onClick={() => setAuf(true)}>{knopf}</button>
    </div>
  );
}

function Zusammenfassung({ kurs, kapitel, offen }: { kurs: KursEintrag; kapitel: KursKapitel; offen: (levelId: string) => boolean }) {
  const erklaer = kapitel.level.filter(istErklaer);
  return (
    <div className="wdh-inhalt">
      {kapitel.fazit && <p className="wdh-fazit"><RichText text={kapitel.fazit} /></p>}
      {erklaer.map((l) => <ErklaerKurz key={l.id} kurs={kurs} level={l} offen={offen(l.id)} />)}
      {!kapitel.fazit && erklaer.length === 0 && <p className="erkl-laedt">Für dieses Kapitel gibt es keine Zusammenfassung.</p>}
    </div>
  );
}

/** Merksätze und Formeln eines Erklär-Levels, höchstens ein Bild hinter „Bild zeigen“ */
function ErklaerKurz({ kurs, level, offen }: { kurs: KursEintrag; level: ErklaerLevel; offen: boolean }) {
  const [bildAuf, setBildAuf] = useState(false);
  const bild = level.bloecke.find((b) => b.typ === "bild");
  return (
    <div className="wdh-erklaer">
      <h3>{level.titel}</h3>
      {level.bloecke.filter((b) => b.typ === "merke" || b.typ === "formel").map((b, i) => <Block key={i} b={b} />)}
      {bild && bildAuf && <Block b={bild} />}
      <div className="wdh-knoepfe">
        {bild && <button type="button" className="button secondary" aria-expanded={bildAuf} onClick={() => setBildAuf(!bildAuf)}><BildSymbol size={18} aria-hidden="true" /> {bildAuf ? "Bild ausblenden" : "Bild zeigen"}</button>}
        {offen && <a className="button ghost" href={`#/kurs/${kurs.id}/${level.id}`}>Ganze Erklärung <ArrowRight size={18} aria-hidden="true" /></a>}
      </div>
    </div>
  );
}

function Selbsttest({ kurs, fragen, stand, offen }: { kurs: KursEintrag; fragen: WiederholFrage[]; stand: KursStand; offen: (levelId: string) => boolean }) {
  const geschafft = useMemo(() => fragen.filter((f) => stand[f.levelId]?.geschafft), [fragen, stand]);
  const [alle, setAlle] = useState(false);
  const vorrat = alle ? fragen : geschafft;
  const [saat] = useState(() => `${kurs.id}:${Math.random()}`);
  const [runde, setRunde] = useState(0);
  const [wahl, setWahl] = useState<Record<string, number>>({});
  const zug = frageRunde(vorrat.length, saat, runde).map((i) => vorrat[i]!);
  const fertig = zug.length > 0 && zug.every((f) => wahl[f.key] !== undefined);
  if (fragen.length === 0) return null;
  const neu = (mitAllen: boolean) => { setWahl({}); if (mitAllen !== alle) { setAlle(mitAllen); setRunde(0); } else setRunde(runde + 1); };
  return (
    <section className="erkl-pruefen wdh-test" aria-labelledby="wdh-test-h">
      <h2 id="wdh-test-h">Kannst du das noch?</h2>
      {geschafft.length < fragen.length && (
        <div className="wdh-verdeckt">
          <span>{alle ? "Mit Fragen zu Leveln, die du noch nicht geschafft hast." : geschafft.length ? "Nur Fragen zu Leveln, die du geschafft hast." : "Hier kommen Fragen zu den Leveln, die du geschafft hast."}</span>
          <button type="button" className="button secondary" onClick={() => neu(!alle)}>{alle ? "Nur geschaffte Level" : "Alle Fragen"}</button>
        </div>
      )}
      {zug.map((f) => {
        const w = wahl[f.key];
        const richtig = w === f.frage.richtig;
        return (
          <div key={`${runde}:${f.key}`} className="erkl-frage wdh-karte">
            <Auswahl def={f.frage} saat={`${f.key}:wdh`} wahl={w ?? null} fest={w !== undefined} aufloesen={w !== undefined} onWahl={(i) => setWahl((alt) => ({ ...alt, [f.key]: i }))} />
            <div role="status" aria-live="polite">
              {w !== undefined && (
                <div className={"wdh-rueck " + (richtig ? "ok" : "nein")}>
                  <p>{richtig ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />} <strong>{richtig ? "Richtig." : "Nicht ganz."}</strong> {f.frage.erklaerung && <RichText text={f.frage.erklaerung} />}</p>
                  {offen(f.levelId) && <a className="wdh-link" href={`#/kurs/${kurs.id}/${f.levelId}`}>Nochmal ansehen: {f.levelTitel}</a>}
                </div>
              )}
            </div>
          </div>
        );
      })}
      {fertig && <p className="wdh-summe" role="status">{zug.filter((f) => wahl[f.key] === f.frage.richtig).length} von {zug.length} richtig.</p>}
      {zug.length > 0 && vorrat.length > 1 && <div className="kurs-knoepfe"><button type="button" className={"button " + (fertig ? "primary" : "secondary")} onClick={() => neu(alle)}><RefreshCw size={18} aria-hidden="true" /> Neue Fragen</button></div>}
    </section>
  );
}
