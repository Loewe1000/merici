// Ein Zugspiel zu zweit an zwei Geräten: Variante wählen oder beitreten, dann spielen beide live. Räume und Züge laufen über
// packages/kern/server/spiele.ts.
import { useEffect, useState } from "react";
import { profil } from "@schule/kern/src/shared/profil";
import { SPIELE } from "@schule/kern/src/spiele";
import { ErrorBox, Loading } from "@schule/kern/src/ui/common";
import { Beitreten, Warten } from "@schule/kern/src/ui/spiele/RaumWahl";
import { SpielRahmen } from "@schule/kern/src/ui/spiele/SpielRahmen";
import { spieleApi, type RaumSicht } from "@schule/kern/src/ui/spiele/spiele-api";
import { useKursMelden } from "@schule/kern/src/ui/useKursMelden";
import { meldeStelle, type KursExtraProps } from "@schule/kurse/src/ui/kinderkurs/KursSeite";
import "@schule/kern/src/ui/spiele/spiele.css";
import "../../spiele/ui";
import { standText } from "../spielwerk/stand.js";
import { RaumPartie, VarianteAnleitung } from "./Partie";
import { zuZweitSpiel } from "./stufenspiele";
import "./stufenspiele.css";
import "../term-transporter/term-transporter.css";

// Nach dem Neuladen der Seite geht die Partie weiter
const ort = (spiel: string) => `${profil.storage.dot}.${spiel}.raum`;
const gemerkt = (spiel: string) => { try { return sessionStorage.getItem(ort(spiel)); } catch { return null; } };
const merke = (spiel: string, id: string | null) => { try { if (id) sessionStorage.setItem(ort(spiel), id); else sessionStorage.removeItem(ort(spiel)); } catch { /* dann ohne Wiederkommen */ } };

export function ZuZweit({ kurs, zurueck, person }: KursExtraProps) {
  const spiel = zuZweitSpiel(kurs.id)!;
  const varianten = kurs.kapitel.map((k) => SPIELE[spiel]!.varianten.find((v) => k.id === `${kurs.id}-${v.id}`)!);
  const [raum, setRaum] = useState<RaumSicht | null>(null);
  const [laedt, setLaedt] = useState(() => !!gemerkt(spiel));
  const [fehler, setFehler] = useState<string | null>(null);
  const { oeffne: meldeFehler, dialog } = useKursMelden(person);

  useEffect(() => {
    const id = gemerkt(spiel);
    if (!id) return;
    let aus = false;
    spieleApi.raum(id, 0).then((r) => { if (r.verlassen) merke(spiel, null); else if (!aus) setRaum(r); }, () => merke(spiel, null)).finally(() => { if (!aus) setLaedt(false); });
    return () => { aus = true; };
  }, [spiel]);

  const betrete = (r: RaumSicht) => { merke(spiel, r.id); setRaum(r); };
  const verlasse = () => {
    if (raum) void spieleApi.verlassen(raum.id).catch(() => undefined);
    merke(spiel, null);
    setRaum(null);
  };
  const eroeffne = async (variante: string) => {
    setFehler(null);
    try { betrete(await spieleApi.neu(spiel, variante)); } catch (e) { setFehler((e as Error).message); }
  };

  if (laedt) return <main className="page"><Loading /></main>;
  if (raum?.gegner) {
    return (
      <main className="stufenspiel">
        <SpielRahmen key={raum.id} spiel={`${spiel}:${raum.variante}`} zurueck="Spiel verlassen" onZurueck={verlasse}
          chip={`${varianten.find((v) => v.id === raum.variante)?.titel} · zu zweit`} anleitung={<VarianteAnleitung spiel={spiel} variante={raum.variante} />}
          onMelden={(feld) => meldeFehler({ ...meldeStelle(kurs), art: "spiel", stand: standText([["Zu zweit", raum.variante], ["Spielfeld", feld, 900]]) })}>
          <RaumPartie raum={raum} verlasse={verlasse} />
        </SpielRahmen>
        {dialog}
      </main>
    );
  }
  return (
    <main className="page stufen-zu-zweit">
      <nav className="breadcrumb" aria-label="Pfad">
        <a href={zurueck}>{kurs.titel}</a>
        <span className="crumb-sep" aria-hidden="true">›</span><span aria-current="page">Zu zweit</span>
      </nav>
      <h1>{raum ? varianten.find((v) => v.id === raum.variante)?.titel : "Zu zweit"}</h1>
      {raum ? <Warten raum={raum} onLos={betrete} onAbbrechen={verlasse} /> : (
        <>
          <p>Jeder spielt an seinem eigenen Gerät. Wähle ein Spiel, dann bekommst du einen Code für dein Gegenüber.</p>
          <section className="term-beitreten" aria-label="Mitspielen">
            <h2>Mitspielen</h2>
            <Beitreten spiel={spiel} onRaum={betrete} />
          </section>
          {fehler && <ErrorBox message={fehler} />}
          <ul className="term-spiele">
            {varianten.map((v) => (
              <li key={v.id}><button type="button" onClick={() => void eroeffne(v.id)}><strong>{v.titel}</strong><span>{v.kurz}</span></button></li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
