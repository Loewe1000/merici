// Term-Transporter zu zweit: Spiel wählen oder beitreten, dann spielen beide live an ihrem eigenen Gerät. Raum und Züge laufen
// über die Räume der Lernspiele (packages/kern/server/spiele.ts), die Bedienung bringt das Spiel mit.
import { useEffect, useState } from "react";
import { profil } from "@schule/kern/src/shared/profil";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { useRaumPartie } from "@schule/kern/src/ui/spiele/partie";
import { Beitreten, Warten } from "@schule/kern/src/ui/spiele/RaumWahl";
import { spieleApi, type RaumSicht } from "@schule/kern/src/ui/spiele/spiele-api";
import { meldeStelle, type KursExtraProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import { Halle } from "./Halle";
import { starteZuZweit, type SpielZuZweit } from "./spiel/index.js";
import { VARIANTEN, type ZuZweitStand } from "./spiel/zuzweit-regeln.js";
import { TERM_ZU_ZWEIT } from "./zu-zweit";

// Nach dem Neuladen der Seite geht die Partie weiter
const RAUM = `${profil.storage.dot}.term-transporter.raum`;
const gemerkt = () => { try { return sessionStorage.getItem(RAUM); } catch { return null; } };
const merke = (id: string | null) => { try { if (id) sessionStorage.setItem(RAUM, id); else sessionStorage.removeItem(RAUM); } catch { /* dann ohne Wiederkommen */ } };

export function ZuZweit({ kurs, zurueck, person }: KursExtraProps) {
  const [raum, setRaum] = useState<RaumSicht | null>(null);
  const [laedt, setLaedt] = useState(() => !!gemerkt());

  useEffect(() => {
    const id = gemerkt();
    if (!id) return;
    let aus = false;
    spieleApi.raum(id, 0).then((r) => { if (r.verlassen) merke(null); else if (!aus) setRaum(r); }, () => merke(null)).finally(() => { if (!aus) setLaedt(false); });
    return () => { aus = true; };
  }, []);

  const betrete = (r: RaumSicht) => { merke(r.id); setRaum(r); };
  const verlasse = () => {
    if (raum) void spieleApi.verlassen(raum.id).catch(() => undefined);
    merke(null);
    setRaum(null);
  };

  if (laedt) return <main className="page"><Loading /></main>;
  if (raum?.gegner) return <Partie key={raum.id} start={raum} verlasse={verlasse} kurs={kurs} person={person} />;
  return (
    <main className="page term-zu-zweit">
      <nav className="breadcrumb" aria-label="Pfad">
        <a href={zurueck}>{kurs.titel}</a>
        <span className="crumb-sep" aria-hidden="true">›</span><span aria-current="page">Zu zweit</span>
      </nav>
      <h1>{raum ? VARIANTEN.find((v) => v.id === raum.variante)?.titel : "Zu zweit"}</h1>
      {raum ? <Warten raum={raum} onLos={betrete} onAbbrechen={verlasse} /> : <Auswahl onRaum={betrete} />}
    </main>
  );
}

function Auswahl({ onRaum }: { onRaum(raum: RaumSicht): void }) {
  const [fehler, setFehler] = useState<string | null>(null);
  const eroeffne = async (variante: string) => {
    setFehler(null);
    try { onRaum(await spieleApi.neu(TERM_ZU_ZWEIT.id, variante)); } catch (e) { setFehler((e as Error).message); }
  };
  return (
    <>
      <p>Jeder spielt an seinem eigenen Gerät. Wähle ein Spiel, dann bekommst du einen Code für dein Gegenüber.</p>
      <section className="term-beitreten" aria-label="Mitspielen">
        <h2>Mitspielen</h2>
        <Beitreten spiel={TERM_ZU_ZWEIT.id} onRaum={onRaum} />
      </section>
      {fehler && <ErrorBox message={fehler} />}
      {[true, false].map((gegen) => (
        <section key={String(gegen)}>
          <h2>{gegen ? "Gegeneinander" : "Miteinander"}</h2>
          <ul className="term-spiele">
            {VARIANTEN.filter((v) => v.gegen === gegen).map((v) => (
              <li key={v.id}>
                <button type="button" onClick={() => void eroeffne(v.id)}><strong>{v.titel}</strong><span>{v.kurz}</span></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function Partie({ start, verlasse, kurs, person }: { start: RaumSicht; verlasse(): void } & Pick<KursExtraProps, "kurs" | "person">) {
  const { raum, stand, sitz, gegner, zug, verlassen, stoerung } = useRaumPartie<ZuZweitStand, unknown>(start);
  const [spiel, setSpiel] = useState<SpielZuZweit | null>(null);
  // Die Fassung zählt mit: Auch ein gleich aussehender Stand ist die Antwort auf einen Zug
  useEffect(() => { spiel?.zeige(stand, sitz, gegner); }, [spiel, raum.fassung]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Halle<SpielZuZweit> zurueckText="Spiel verlassen" zurueck={verlasse} stelle={meldeStelle(kurs)} person={person} onSpiel={setSpiel} starte={(element, rahmen) => starteZuZweit(element, { ...rahmen, senden: zug })}>
      {verlassen ? (
        <div className="term-ende" role="alertdialog" aria-label="Spiel beendet">
          <p>{gegner} hat das Spiel verlassen.</p>
          <button type="button" className="button primary" autoFocus onClick={verlasse}>Zur Auswahl</button>
        </div>
      ) : stoerung && <p className="term-stoerung" role="status">{stoerung}</p>}
    </Halle>
  );
}
