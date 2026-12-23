// Spielbereich einer Spiel-Übung (BlockPage): Variante wählen, dann gegen die App (Stufe, wer anfängt) oder zu zweit
// an zwei Tablets (Spiel eröffnen → vierstelliger Code, oder einem offenen Spiel aus der Klasse beitreten).
// Sterne: höchste Stufe, auf der das Kind gegen die App gewonnen hat (je Variante). Keine Ranglisten.
import { useCallback, useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import { Finale } from "./gefuehl/Finale";
import { useGefuehl } from "./gefuehl/kontext";
import { Titelkarte } from "./gefuehl/Titelkarte";
import { weltVon } from "./gefuehl/welten";
import { SPIELE } from "../../spiele";
import type { GegnerStufe, Sitz } from "../../spiele/types";
import { NimBrett } from "./NimBrett";
import { SchiffeBrett } from "./SchiffeBrett";
import { BRETTER, registriereSpielUi, SOLO_UI, WELTEN } from "./registry";
import { SoloBereich } from "./SoloBereich";
import { SpielRahmen } from "./SpielRahmen";
import { useAppPartie, useRaumPartie, type Partie } from "./partie";
import { spieleApi, type Bestwerte, type OffenerRaum, type RaumSicht } from "./spiele-api";
import "./spiele.css";

type Ansicht =
  | { art: "wahl" }
  | { art: "app"; stufe: GegnerStufe; beginnt: Sitz; runde: number }
  | { art: "warten"; raum: RaumSicht }
  | { art: "zwei"; raum: RaumSicht };

const STUFEN: { stufe: GegnerStufe; name: string; kurz: string }[] = [
  { stufe: 1, name: "Stufe 1", kurz: "Die App probiert herum." },
  { stufe: 2, name: "Stufe 2", kurz: "Die App spielt manchmal klug." },
  { stufe: 3, name: "Stufe 3", kurz: "Die App spielt so gut sie kann." },
];

registriereSpielUi("nim-zahlenstrahl", { brett: NimBrett as never });
registriereSpielUi("schiffe-koordinaten", { brett: SchiffeBrett as never });

export function SpielBereich({ spiel, angemeldet }: { spiel: string; angemeldet: boolean }) {
  if (SOLO_UI[spiel] || !SPIELE[spiel]) return <SoloBereich spiel={spiel} angemeldet={angemeldet} />;
  return <ZugSpielBereich spiel={spiel} angemeldet={angemeldet} />;
}

function ZugSpielBereich({ spiel, angemeldet }: { spiel: string; angemeldet: boolean }) {
  const def = SPIELE[spiel];
  const [variante, setVariante] = useState(def.varianten[0].id);
  const [ansicht, setAnsicht] = useState<Ansicht>({ art: "wahl" });
  const [stufe, setStufe] = useState<GegnerStufe>(1);
  const [beginnt, setBeginnt] = useState<Sitz>(0);
  const [best, setBest] = useState<Bestwerte | null>(null);

  useEffect(() => { if (angemeldet) spieleApi.bestwerte(spiel).then(setBest).catch(() => setBest(null)); }, [spiel, angemeldet]);

  const ende = useCallback((gewonnen: boolean) => {
    if (ansicht.art !== "app" || !angemeldet) return;
    spieleApi.ergebnis(spiel, variante, ansicht.stufe, gewonnen).then(setBest).catch(() => undefined);
  }, [ansicht, angemeldet, spiel, variante]);

  if (ansicht.art === "app") {
    return (
      <SpielRahmen spiel={`${spiel}:${variante}`} zurueck="Spiele" onZurueck={() => setAnsicht({ art: "wahl" })}
        chip={`Gegen die App · Stufe ${ansicht.stufe}`} anleitung={<VarianteAnleitung v={def.varianten.find((v) => v.id === variante)} />}>
        <AppPartie key={`${ansicht.stufe}-${ansicht.runde}`} spiel={spiel} variante={variante} stufe={ansicht.stufe} beginnt={ansicht.beginnt} onEnde={ende}
          nochmal={() => setAnsicht({ ...ansicht, runde: ansicht.runde + 1 })}
          naechste={ansicht.stufe < 3 ? () => { const s = (ansicht.stufe + 1) as GegnerStufe; setStufe(s); setAnsicht({ ...ansicht, stufe: s, runde: 1 }); } : undefined} />
      </SpielRahmen>
    );
  }
  if (ansicht.art === "warten") return <Warten raum={ansicht.raum} onLos={(raum) => setAnsicht({ art: "zwei", raum })} onAbbrechen={() => { void spieleApi.verlassen(ansicht.raum.id).catch(() => undefined); setAnsicht({ art: "wahl" }); }} />;
  if (ansicht.art === "zwei") {
    return (
      <SpielRahmen spiel={`${spiel}:${ansicht.raum.variante}`} zurueck="Spiele" onZurueck={() => { void spieleApi.verlassen(ansicht.raum.id).catch(() => undefined); setAnsicht({ art: "wahl" }); }}
        chip="Zu zweit" anleitung={<VarianteAnleitung v={def.varianten.find((v) => v.id === ansicht.raum.variante)} />}>
        <RaumPartie raum={ansicht.raum} />
      </SpielRahmen>
    );
  }

  const welt = WELTEN[spiel] ?? weltVon(spiel);
  return (
    <section className="spiel-bereich spiel-start" data-welt={welt}>
      <div className="sg-start">
      <Titelkarte spiel={spiel} titel={def.titel} welt={welt} />
      <div className="sg-start-wahl">
      <fieldset className="spiel-wahl">
        <legend>Welches Spiel?</legend>
        {def.varianten.map((v) => (
          <label key={v.id} className={"spiel-karte" + (variante === v.id ? " gewaehlt" : "")}>
            <input type="radio" name="variante" checked={variante === v.id} onChange={() => setVariante(v.id)} />
            <strong>{v.titel}{!!best?.sterne[v.id] && <span className="spiel-sterne" aria-label={`${best.sterne[v.id]} von 3 Sternen`}>{"★".repeat(best.sterne[v.id])}{"☆".repeat(3 - best.sterne[v.id])}</span>}</strong>
            <span>{v.kurz}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="spiel-wahl klein">
        <legend>Welche Stufe?</legend>
        {STUFEN.map((s) => (
          <label key={s.stufe} className={"spiel-karte" + (stufe === s.stufe ? " gewaehlt" : "")}>
            <input type="radio" name="stufe" checked={stufe === s.stufe} onChange={() => setStufe(s.stufe)} />
            <strong>{s.name}</strong>
            <span>{s.kurz}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="spiel-wahl klein">
        <legend>Wer fängt an?</legend>
        {([[0, "Ich fange an"], [1, "Die App fängt an"]] as const).map(([sitz, text]) => (
          <label key={sitz} className={"spiel-karte" + (beginnt === sitz ? " gewaehlt" : "")}>
            <input type="radio" name="beginnt" checked={beginnt === sitz} onChange={() => setBeginnt(sitz)} />
            <strong>{text}</strong>
          </label>
        ))}
      </fieldset>
      <p className="spiel-ziel">{(() => { const z = def.varianten.find((v) => v.id === variante)?.ziel; return z ? z + " " : ""; })()}Gewinnst du auf Stufe {stufe}, bekommst du {stufe === 1 ? "einen Stern" : `${stufe} Sterne`}.</p>
      <div className="spiel-los"><button type="button" className="button primary big" onClick={() => setAnsicht({ art: "app", stufe, beginnt, runde: 1 })}>Los geht’s</button></div>
      </div>
      </div>
      {angemeldet && <ZuZweit spiel={spiel} variante={variante} onRaum={(raum) => setAnsicht(raum.gegner ? { art: "zwei", raum } : { art: "warten", raum })} />}
    </section>
  );
}

/** „So geht’s“ eines Zugspiels: Satz der Variante und, wenn vorhanden, die Bedienung */
function VarianteAnleitung({ v }: { v?: { kurz: string; anleitung?: string; ziel?: string } }) {
  return <>{v && <p>{v.kurz}</p>}{v?.anleitung && <p>{v.anleitung}</p>}{v?.ziel && <p>{v.ziel}</p>}</>;
}

function Brett({ spiel, partie }: { spiel: string; partie: Partie<unknown, unknown> }) {
  const B = BRETTER[spiel];
  return B ? <B partie={partie} /> : <p className="calm-note">Dieses Spiel gibt es gerade nicht.</p>;
}

function AppPartie({ spiel, variante, stufe, beginnt, onEnde, nochmal, naechste }: { spiel: string; variante: string; stufe: GegnerStufe; beginnt: Sitz; onEnde: (g: boolean) => void; nochmal: () => void; naechste?: () => void }) {
  const partie = useAppPartie<unknown, unknown>(spiel, variante, stufe, beginnt, onEnde);
  useSieg(partie.sieger === partie.sitz);
  const tipp = SPIELE[spiel]?.tippNachNiederlage;
  return (
    <>
      <Brett spiel={spiel} partie={partie} />
      {partie.sieger !== null && (
        <Finale geschafft={partie.sieger === 0} stufe={stufe}
          titel={partie.sieger === 0 ? `Stufe ${stufe} geschafft!` : "Diesmal hat die App gewonnen."}
          text={<p>{partie.sieger === 0 ? (stufe < 3 ? "Traust du dich an die nächste Stufe?" : "Das war die schwerste Stufe.") : "Gut gekämpft. Gleich noch eine Runde?"}</p>}
          extra={partie.sieger !== 0 && tipp ? <details className="spiel-tipp"><summary><Lightbulb size={18} aria-hidden="true" /> Tipp</summary><p>{tipp}</p></details> : undefined}
          knoepfe={<>
            {partie.sieger === 0 && naechste && <button type="button" className="button primary" onClick={naechste}>Stufe {stufe + 1}</button>}
            <button type="button" className={"button" + (partie.sieger === 0 && naechste ? "" : " primary")} onClick={nochmal}>Nochmal</button>
          </>} />
      )}
    </>
  );
}

/** Funken auf dem Brett, sobald das Kind gewonnen hat */
function useSieg(gewonnen: boolean) {
  const { melde } = useGefuehl();
  useEffect(() => { if (gewonnen) melde("sieg"); }, [gewonnen, melde]);
}

function RaumPartie({ raum }: { raum: RaumSicht }) {
  const partie = useRaumPartie<unknown, unknown>(raum);
  useSieg(partie.sieger === partie.sitz);
  const meldung = partie.stoerung ?? (partie.verlassen && partie.sieger === null ? `${partie.gegner} hat das Spiel verlassen.` : null);
  // Störung oder „verlassen“ ersetzt die Statuszeile des Bretts (immer genau eine Statuszeile, spiele.css: .spiel-gestoert)
  return (
    <div className={"spiel-raum" + (meldung ? " spiel-gestoert" : "")}>
      {meldung && <p className={"spiel-status spiel-raum-meldung " + (partie.stoerung ? "falsch" : "info")} role="status">{meldung}</p>}
      <Brett spiel={raum.spiel} partie={partie} />
    </div>
  );
}

function ZuZweit({ spiel, variante, onRaum }: { spiel: string; variante: string; onRaum: (r: RaumSicht) => void }) {
  const [offen, setOffen] = useState<OffenerRaum[]>([]);
  const [code, setCode] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  useEffect(() => {
    let aus = false;
    const laden = () => spieleApi.offen(spiel).then((r) => { if (!aus) setOffen(r.raeume); }).catch(() => undefined);
    void laden();
    const t = setInterval(laden, 4000);
    return () => { aus = true; clearInterval(t); };
  }, [spiel]);
  const beitreten = async (ziel: { code?: string; id?: string }) => {
    setFehler(null);
    try { onRaum(await spieleApi.beitreten(ziel)); } catch (error) { setFehler((error as Error).message); }
  };
  const def = SPIELE[spiel];
  return (
    <div className="spiel-modus">
      <h2>Zu zweit</h2>
      <p className="spiel-ziel">Jede und jeder an einem eigenen Tablet. Eröffne ein Spiel oder tritt einem bei.</p>
      <button type="button" className="button primary" onClick={async () => { setFehler(null); try { onRaum(await spieleApi.neu(spiel, variante)); } catch (error) { setFehler((error as Error).message); } }}>Spiel eröffnen</button>
      {offen.length > 0 && (
        <ul className="spiel-offen">
          {offen.map((r) => (
            <li key={r.id}>
              <span><strong>{r.gastgeber}</strong> · {def.varianten.find((v) => v.id === r.variante)?.titel}</span>
              <button type="button" className="button" onClick={() => void beitreten({ id: r.id })}>Mitspielen</button>
            </li>
          ))}
        </ul>
      )}
      <form className="spiel-code" onSubmit={(e) => { e.preventDefault(); void beitreten({ code }); }}>
        <label>Code <input inputMode="numeric" pattern="[0-9]*" maxLength={4} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
        <button type="submit" className="button" disabled={code.length !== 4}>Beitreten</button>
      </form>
      {fehler && <p className="spiel-meldung" role="alert">{fehler}</p>}
    </div>
  );
}

function Warten({ raum, onLos, onAbbrechen }: { raum: RaumSicht; onLos: (r: RaumSicht) => void; onAbbrechen: () => void }) {
  useEffect(() => {
    let aus = false;
    const schleife = async () => {
      let v = raum.fassung;
      while (!aus) {
        try {
          const neu = await spieleApi.raum(raum.id, v);
          if (aus) return;
          v = neu.fassung;
          if (neu.gegner) { onLos(neu); return; }
        } catch { await new Promise((r) => setTimeout(r, 3000)); }
      }
    };
    void schleife();
    return () => { aus = true; };
  }, [raum.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="spiel-bereich spiel-warten">
      <p><strong>Dein Spiel ist offen.</strong> Sag deinem Gegenüber diesen Code:</p>
      <p className="spiel-code-gross" aria-label={`Code ${raum.code.split("").join(" ")}`}>{raum.code}</p>
      <p className="spiel-ziel">Deine Klasse sieht das Spiel auch in ihrer Liste. Wir warten auf Mitspieler …</p>
      <button type="button" className="button" onClick={onAbbrechen}>Abbrechen</button>
    </section>
  );
}
