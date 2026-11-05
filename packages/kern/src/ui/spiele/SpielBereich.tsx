// Spielbereich einer Spiel-Übung (BlockPage): Variante wählen, dann gegen die App (Stufe, wer anfängt) oder zu zweit
// an zwei Tablets (Spiel eröffnen → vierstelliger Code, oder einem offenen Spiel aus der Klasse beitreten).
// Sterne: höchste Stufe, auf der das Kind gegen die App gewonnen hat (je Variante). Keine Ranglisten.
import { useCallback, useEffect, useState } from "react";
import { SPIELE } from "../../spiele";
import type { GegnerStufe, Sitz } from "../../spiele/types";
import type { NimStand, NimZug } from "../../spiele/nim";
import type { SchiffeStand, SchiffeZug } from "../../spiele/schiffe";
import { NimBrett } from "./NimBrett";
import { SchiffeBrett } from "./SchiffeBrett";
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

export function SpielBereich({ spiel, angemeldet }: { spiel: string; angemeldet: boolean }) {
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
      <section className="spiel-bereich">
        <SpielKopf titel={def.varianten.find((v) => v.id === variante)?.titel ?? ""} unter={`Gegen die App, Stufe ${ansicht.stufe}`} onZurueck={() => setAnsicht({ art: "wahl" })} />
        <AppPartie key={ansicht.runde} spiel={spiel} variante={variante} stufe={ansicht.stufe} beginnt={ansicht.beginnt} onEnde={ende}
          nochmal={() => setAnsicht({ ...ansicht, runde: ansicht.runde + 1 })} />
      </section>
    );
  }
  if (ansicht.art === "warten") return <Warten raum={ansicht.raum} onLos={(raum) => setAnsicht({ art: "zwei", raum })} onAbbrechen={() => { void spieleApi.verlassen(ansicht.raum.id).catch(() => undefined); setAnsicht({ art: "wahl" }); }} />;
  if (ansicht.art === "zwei") {
    return (
      <section className="spiel-bereich">
        <SpielKopf titel={def.varianten.find((v) => v.id === ansicht.raum.variante)?.titel ?? ""} unter={`Zu zweit mit ${ansicht.raum.gegner ?? "…"}`} onZurueck={() => { void spieleApi.verlassen(ansicht.raum.id).catch(() => undefined); setAnsicht({ art: "wahl" }); }} />
        <RaumPartie raum={ansicht.raum} />
      </section>
    );
  }

  return (
    <section className="spiel-bereich">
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
      <div className="spiel-modi">
        <div className="spiel-modus">
          <h2>Gegen die App</h2>
          <div className="spiel-stufen" role="radiogroup" aria-label="Stufe">
            {STUFEN.map((s) => (
              <button key={s.stufe} type="button" role="radio" aria-checked={stufe === s.stufe} className={"button" + (stufe === s.stufe ? " primary" : "")} onClick={() => setStufe(s.stufe)} title={s.kurz}>{s.name}</button>
            ))}
          </div>
          <p className="muted small-print">{STUFEN[stufe - 1].kurz} Gewinnst du, bekommst du {stufe === 1 ? "einen Stern" : `${stufe} Sterne`}.</p>
          <div className="spiel-stufen" role="radiogroup" aria-label="Wer fängt an?">
            <button type="button" role="radio" aria-checked={beginnt === 0} className={"button" + (beginnt === 0 ? " primary" : "")} onClick={() => setBeginnt(0)}>Ich fange an</button>
            <button type="button" role="radio" aria-checked={beginnt === 1} className={"button" + (beginnt === 1 ? " primary" : "")} onClick={() => setBeginnt(1)}>Die App fängt an</button>
          </div>
          <button type="button" className="button primary big" onClick={() => setAnsicht({ art: "app", stufe, beginnt, runde: 1 })}>Los geht’s</button>
        </div>
        {angemeldet && <ZuZweit spiel={spiel} variante={variante} onRaum={(raum) => setAnsicht(raum.gegner ? { art: "zwei", raum } : { art: "warten", raum })} />}
      </div>
    </section>
  );
}

function SpielKopf({ titel, unter, onZurueck }: { titel: string; unter: string; onZurueck: () => void }) {
  return (
    <div className="spiel-kopf">
      <button type="button" className="link-button" onClick={onZurueck}>← Spiel wählen</button>
      <div><strong>{titel}</strong> <span className="muted">· {unter}</span></div>
    </div>
  );
}

function Brett({ spiel, partie }: { spiel: string; partie: Partie<unknown, unknown> }) {
  if (spiel === "nim-zahlenstrahl") return <NimBrett partie={partie as Partie<NimStand, NimZug>} />;
  return <SchiffeBrett partie={partie as Partie<SchiffeStand, SchiffeZug>} />;
}

function AppPartie({ spiel, variante, stufe, beginnt, onEnde, nochmal }: { spiel: string; variante: string; stufe: GegnerStufe; beginnt: Sitz; onEnde: (g: boolean) => void; nochmal: () => void }) {
  const partie = useAppPartie<unknown, unknown>(spiel, variante, stufe, beginnt, onEnde);
  return (
    <>
      <Brett spiel={spiel} partie={partie} />
      {partie.sieger !== null && (
        <div className="spiel-ende">
          {partie.sieger === 0 ? <p>Stark! {stufe < 3 ? "Probier als Nächstes die nächste Stufe." : "Du hast die stärkste Stufe geschlagen."}</p>
            : <p>Diesmal hat die App gewonnen. {spiel === "nim-zahlenstrahl" ? "Tipp: Schau dir an, auf welchen Zahlen die App gern landet." : "Tipp: Nach einem Treffer lohnt es sich, daneben weiterzusuchen."}</p>}
          <button type="button" className="button primary" onClick={nochmal}>Nochmal</button>
        </div>
      )}
    </>
  );
}

function RaumPartie({ raum }: { raum: RaumSicht }) {
  const partie = useRaumPartie<unknown, unknown>(raum);
  return (
    <>
      {partie.stoerung && <p className="spiel-meldung" role="alert">{partie.stoerung}</p>}
      {partie.verlassen && partie.sieger === null && <p className="spiel-meldung">{partie.gegner} hat das Spiel verlassen.</p>}
      <Brett spiel={raum.spiel} partie={partie} />
    </>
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
      <p className="muted small-print">Jede und jeder an einem eigenen Tablet. Eröffne ein Spiel oder tritt einem bei.</p>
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
      <p>Dein Spiel ist offen. Sag deinem Gegenüber diesen Code:</p>
      <p className="spiel-code-gross" aria-label={`Code ${raum.code.split("").join(" ")}`}>{raum.code}</p>
      <p className="muted">Kinder aus deiner Klasse sehen das Spiel auch so in ihrer Liste. Warte auf Mitspieler …</p>
      <button type="button" className="button" onClick={onAbbrechen}>Abbrechen</button>
    </section>
  );
}
