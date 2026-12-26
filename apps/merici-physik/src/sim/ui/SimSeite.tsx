// Nur Entwicklung (#/dev/sim/<name>): Simulation zum freien Erkunden, alle Hilfen an (Fehlerquellen, Auswertung, Spulendaten),
// davor die Aufgaben der Simulation mit Prüfung der aktuellen Einstellung, Rohdaten nur im zugeklappten Bereich „Entwickler“.
import { useRef, useState } from "react";
import { RichText } from "../../ui/content/richText";
import { SIMS, SIM_IDS } from "../registry";
import { KURSE } from "../kurse";
import { istVersuch, levelStart, pruefeZustand, type KursLevel } from "../kern/kurs";
import type { SimZustand } from "../kern/typen";
import { LevelAnsicht } from "../kursui/LevelAnsicht";
import { SimPlayer } from "./SimPlayer";
import "./sim.css";

function LevelKarte({ level, simId, z, aktiv, beruehrt, onStart }: { level: KursLevel; simId: string; z: SimZustand; aktiv: boolean; /** Das Kind hat im Versuch etwas verstellt */ beruehrt: boolean; onStart: () => void }) {
  const def = SIMS[simId]!.def;
  const [offen, setOffen] = useState(false);
  // Geprüft wird erst nach einer echten Eingabe im Versuch dieser Aufgabe; vorher gäbe die Prüfung nur den Unterschied zum Start der Aufgabe an
  const pruefung = aktiv && beruehrt && level.ziel.typ === "zustand" ? pruefeZustand(level, def, z) : null;
  return (
    <article className="sim-level">
      <h3>{level.titel}</h3>
      <p><RichText text={level.aufgabe} /></p>
      <div className="sim-level-knoepfe">
        <button type="button" className={"button small " + (aktiv ? "secondary" : "primary")} aria-pressed={aktiv} onClick={onStart}>{aktiv ? "Aufgabe neu starten" : "Aufgabe im Versuch starten"}</button>
        <button type="button" className="button small secondary" aria-expanded={offen} onClick={() => setOffen(!offen)}>{offen ? "Tipps verbergen" : "Tipps zeigen"}</button>
      </div>
      {pruefung && (
        <div className={"sim-level-pruefung" + (pruefung.ok ? " ok" : "")} role="status">
          <p className="sim-level-urteil">{pruefung.ok ? "Geschafft." : "Noch nicht geschafft."}</p>
          <ul>{pruefung.teile.map((t, i) => <li key={i} className={t.ok ? "ok" : ""}><span aria-hidden="true">{t.ok ? "\u2713 " : "\u2717 "}</span>{t.ok ? "Ziel erreicht: " : "Ziel noch offen: "}{t.text}</li>)}</ul>
        </div>
      )}
      {offen && <ol>{level.tipps.map((t, i) => <li key={i}><RichText text={t} /></li>)}</ol>}
    </article>
  );
}

/** Nur für Entwickelnde, zugeklappt: Rohdaten des Levels (Zustand als JSON, Namen der Regler) */
function EntwicklerDaten({ level, simId }: { level: KursLevel; simId: string }) {
  const def = SIMS[simId]!.def;
  return (
    <p className="sim-level-art">{level.titel}: Ziel {level.ziel.typ === "zustand" ? "Zustand der Simulation" : "Ergebnis (Zahl mit Toleranz)"}. Gesperrt: {(level.setup.gesperrt ?? []).join(", ") || "nichts"}. Start: {JSON.stringify(levelStart(def, level))}</p>
  );
}

export function SimSeite({ simId, bild = false, probe = false, level }: { simId: string; /** das Level in der echten Level-Ansicht (Entwurf, der in keinem Kurs steht) */ probe?: boolean; /** nur die Bühne (Vorschaubild eines Kurses) */ bild?: boolean; /** Startzustand dieses Levels */ level?: string }) {
  // pro Simulation neu aufbauen: sonst bliebe der Zustand der vorigen Simulation stehen, wenn nur die Adresse wechselt
  if (bild) return <SimBild key={`${simId}:${level ?? ""}`} simId={simId} levelId={level} />;
  if (probe) return <LevelProbe key={`${simId}:${level ?? ""}`} simId={simId} levelId={level} />;
  return <SimSeiteInnen key={simId} simId={simId} />;
}

/** Ein Level aus registry.ts so, wie Kinder es sähen; der Kurs darum herum ist nur ein Platzhalter und steht in keiner Liste */
function LevelProbe({ simId, levelId }: { simId: string; levelId?: string }) {
  const eintrag = SIMS[simId];
  const nummer = eintrag?.level.findIndex((l) => l.id === levelId) ?? -1;
  if (!eintrag || nummer < 0) return <main className="page"><h1>Level nicht gefunden</h1></main>;
  const kapitel = { id: `${simId}-probe`, titel: eintrag.def.titel, lernziel: "", level: eintrag.level };
  return <LevelAnsicht person="gast" kurs={{ id: `${simId}-probe`, sim: simId, titel: eintrag.def.titel, beschreibung: "", kapitel: [kapitel], jahrgang: 0, gebiet: "", platzhalter: true }} kapitel={kapitel} level={eintrag.level[nummer]!} nummer={nummer + 1} />;
}

/** Nur die Bühne über den ganzen Bildschirm, ohne Knöpfe: Vorlage für die Vorschaubilder der Kurse (scripts/kurs-vorschaubilder.sh) */
function SimBild({ simId, levelId }: { simId: string; levelId?: string }) {
  const eintrag = SIMS[simId];
  if (!eintrag) return <main className="page"><h1>Simulation nicht gefunden</h1></main>;
  const alle = [...KURSE.filter((k) => k.sim === simId).flatMap((k) => k.kapitel.flatMap((c) => c.level).filter((l): l is KursLevel => istVersuch(l))), ...eintrag.level];
  // ohne Angabe: ein Level aus der Mitte des Kurses, das einen eingestellten Versuch zeigt (Musterlösung mit Zustand)
  const mitZustand = alle.filter((l) => l.musterloesung.zustand);
  const level = levelId ? alle.find((l) => l.id === levelId) : mitZustand[Math.floor(mitZustand.length / 2)];
  const start = level ? { ...levelStart(eintrag.def, level), ...level.musterloesung.zustand } : undefined;
  // ?modus=schema hinter der Adresse (#/dev/sim/<id>/bild?modus=schema) erzwingt das Schema (Vorher-Nachher-Bilder der 3D-Szenen)
  // ?ansicht=<id> wählt die Kameraansicht
  const abfrage = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  const schema = abfrage.get("modus") === "schema" || !!level?.setup.schema;
  return (
    <main className="sim-seite-dev sim-bild">
      <SimPlayer simId={simId} start={start} modus={schema ? "schema" : "real"} ansicht={abfrage.get("ansicht") ?? undefined} tabelle={false} labor={{ titel: "", frei: true }} />
    </main>
  );
}

function SimSeiteInnen({ simId }: { simId: string }) {
  const eintrag = SIMS[simId];
  const [z, setZ] = useState<SimZustand | null>(null);
  /** Zustand direkt nach dem Aufbau des Versuchs (Vergleich: hat das Kind etwas verstellt?) */
  const basis = useRef<string | null>(null);
  const [aktiv, setAktiv] = useState<KursLevel | null>(null);
  const [lauf, setLauf] = useState(0);
  /** Zahl der Messwerte in der Tabelle des Versuchs und Hinweis, wenn eine neue Aufgabe sie verwirft */
  const zeilen = useRef(0);
  const [verworfen, setVerworfen] = useState(0);
  if (!eintrag) {
    return (
      <main className="page">
        <h1>Simulation nicht gefunden</h1>
        <p>Es gibt: {SIM_IDS.map((id, i) => <span key={id}>{i > 0 && ", "}<a href={`#/dev/sim/${id}`}>{id}</a></span>)}</p>
        <p><a href="#/dev">Zur Entwickler-Vorschau</a></p>
      </main>
    );
  }
  const def = eintrag.def;
  const beruehrt = z !== null && basis.current !== null && JSON.stringify(z) !== basis.current;
  const starte = (l: KursLevel) => { setVerworfen(zeilen.current); zeilen.current = 0; basis.current = null; setZ(null); setAktiv(l); setLauf((n) => n + 1); };
  const aufgaben = z && eintrag.level.length > 0 ? (
    <div className="sim-level-liste">
      {verworfen > 0 && <p className="sim-level-art" role="status">{verworfen === 1 ? "Die eine Messung" : `Die ${verworfen} Messungen`} aus dem vorigen Versuch {verworfen === 1 ? "ist" : "sind"} weg: Jede Aufgabe beginnt mit leerer Tabelle.</p>}
      {eintrag.level.map((l) => <LevelKarte key={l.id} level={l} simId={simId} z={z} aktiv={aktiv?.id === l.id} beruehrt={beruehrt} onStart={() => starte(l)} />)}
    </div>
  ) : <p className="sim-level-art">Zu diesem Versuch gibt es noch keine Aufgaben.</p>;
  return (
    <main className="sim-seite-dev">
      <SimPlayer
        key={`${aktiv?.id ?? "frei"}:${lauf}`}
        simId={simId}
        start={aktiv ? levelStart(def, aktiv) : undefined}
        gesperrt={aktiv?.setup.gesperrt ?? []}
        auswertung
        mindestMessungen={aktiv?.ziel.typ === "messreihe" || aktiv?.ziel.typ === "kontrollreihe" ? aktiv.ziel.n : aktiv?.ziel.typ === "ergebnis" ? aktiv.ziel.mindest : undefined}
        fehlerquellen
        onTabelle={(t) => { zeilen.current = t.zeilen.length; }}
        onZustand={(zz) => { if (basis.current === null) basis.current = JSON.stringify(zz); setZ(zz); }}
        labor={{
          frei: true,
          titel: def.titel,
          zurueck: { href: "#/dev", text: "Entwickler" },
          fuss: (a) => a.tabelle && <button type="button" className="kr-haupt mt-uebernehmen" onClick={a.messen}>Messwert übernehmen</button>,
          inhalt: () => <><h2>Aufgaben ({eintrag.level.length})</h2>{aufgaben}<details><summary>Entwickler</summary>{eintrag.level.map((l) => <EntwicklerDaten key={l.id} level={l} simId={simId} />)}</details></>,
        }}
      />
    </main>
  );
}
