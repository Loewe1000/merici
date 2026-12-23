// Spiel „Gauß-Werkstatt“ (Q Kapitel 1): Zeilenoperationen wählen, Stufenform erreichen, Lösbarkeit benennen. Logik: ../gauss.ts.
// Die App rechnet die Zeilen, das Kind entscheidet, was gerechnet wird. Alle Knöpfe mindestens 44 px, kein Ziehen.
import { useMemo, useState } from "react";
import { Minus, Plus, RotateCcw, Undo2 } from "lucide-react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, leseZahl, useRunden, zahl, zufall, type Runden } from "./runden";
import {
  ARTEN, GAUSS_STUFEN, MAX_FAKTOR, artHinweis, gaussArten, gaussRunde, gleichungText, istStufenform, kopie, tausche, wende, zeilenName,
  type Art, type GaussRunde, type Matrix,
} from "../gauss";
import "./gauss.css";

function Schema({ m, markiert }: { m: Matrix; markiert?: number[] }) {
  return (
    <table className="gw-schema" aria-label="Zahlenschema des Gleichungssystems">
      <thead>
        <tr><th /><th>x</th><th>y</th><th>z</th><th className="gw-strich" aria-hidden="true" /><th>rechts</th></tr>
      </thead>
      <tbody>
        {m.map((z, i) => (
          <tr key={i} className={markiert?.includes(i) ? "markiert" : ""}>
            <th scope="row">{zeilenName(i)}</th>
            {z.slice(0, 3).map((x, k) => <td key={k} className={x === 0 ? "null" : ""}>{zahl(x)}</td>)}
            <td className="gw-strich" aria-hidden="true" />
            <td>{zahl(z[3])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Zaehler({ wert, name, onWert, aus }: { wert: number; name: string; onWert: (v: number) => void; aus: boolean }) {
  return (
    <span className="gw-zaehler">
      <button type="button" className="button gw-knopf" disabled={aus || wert <= -MAX_FAKTOR} aria-label={`${name} kleiner`} onClick={() => onWert(wert - 1)}><Minus size={20} aria-hidden="true" /></button>
      <span className="gw-wert" aria-label={`${name}: ${wert}`}>{zahl(wert)}</span>
      <button type="button" className="button gw-knopf" disabled={aus || wert >= MAX_FAKTOR} aria-label={`${name} größer`} onClick={() => onWert(wert + 1)}><Plus size={20} aria-hidden="true" /></button>
    </span>
  );
}

function Zeilenwahl({ wert, onWert, aus, name }: { wert: number; onWert: (i: number) => void; aus: boolean; name: string }) {
  return (
    <span className="gw-zeilen" role="group" aria-label={name}>
      {[0, 1, 2].map((i) => (
        <button key={i} type="button" className={"button gw-knopf gw-zeile" + (wert === i ? " an" : "")} aria-pressed={wert === i} disabled={aus} onClick={() => onWert(i)}>{zeilenName(i)}</button>
      ))}
    </span>
  );
}

function Rechenfeld({ runde, r }: { runde: GaussRunde; r: Runden }) {
  const [m, setM] = useState<Matrix>(() => kopie(runde.start));
  const [verlauf, setVerlauf] = useState<Matrix[]>([]);
  const [ziel, setZiel] = useState(1);
  const [quelle, setQuelle] = useState(0);
  const [a, setA] = useState(1);
  const [b, setB] = useState(0);
  const [phase, setPhase] = useState<"umformen" | "antwort">("umformen");
  const [art, setArt] = useState<Art | null>(null);
  const [zeile3, setZeile3] = useState(false);
  const [lesen, setLesen] = useState(["", ""]);
  const [werte, setWerte] = useState(["", "", ""]);
  const aus = r.wartet || r.vorbei;
  // gezählt wird jeder Zug, auch ein zurückgenommener: sonst wäre das Zugziel wirkungslos
  const [zuege, setZuege] = useState(0);
  const umformen = phase === "umformen";

  const veraendert = !(a === 1 && b === 0);
  const vorschau = veraendert && a !== 0 && (ziel !== quelle || b === 0) ? wende(m, ziel, a, quelle, b)[ziel] : null;

  const zug = (neu: Matrix) => {
    const anzahl = zuege + 1;
    setZuege(anzahl);
    setVerlauf([...verlauf, m]);
    setM(neu);
    if (istStufenform(neu)) {
      setPhase("antwort");
      r.gut(`Stufenform erreicht, nach ${anzahl} ${anzahl === 1 ? "Zug" : "Zügen"} (erlaubt waren ${runde.budget}).`);
    } else if (anzahl >= runde.budget) {
      r.falsch(`Die ${runde.budget} Züge sind aufgebraucht, das System beginnt neu. Welche Zahl soll zuerst null werden?`);
      setM(kopie(runde.start));
      setVerlauf([]);
      setZuege(0);
    }
  };

  const anwenden = () => {
    if (aus || !umformen) return;
    if (a === 0) { r.info("Mit 0 malzunehmen löscht die Zeile. Das ist keine erlaubte Umformung, wähle einen Faktor ungleich 0."); return; }
    if (a === 1 && b === 0) { r.info("Das verändert nichts. Wähle einen anderen Faktor oder addiere ein Vielfaches einer anderen Zeile."); return; }
    if (ziel === quelle && b !== 0) { r.info("Wähle als zweite Zeile eine andere als die, die ersetzt wird."); return; }
    zug(wende(m, ziel, a, quelle, b));
    setA(1); setB(0);
  };
  const tauschen = () => {
    if (aus || !umformen) return;
    if (ziel === quelle) { r.info("Wähle zwei verschiedene Zeilen zum Tauschen."); return; }
    zug(tausche(m, ziel, quelle));
  };
  const zurueck = () => {
    if (aus || verlauf.length === 0) return;
    setM(verlauf[verlauf.length - 1]);
    setVerlauf(verlauf.slice(0, -1));
  };
  const neu = () => {
    if (aus) return;
    setM(kopie(runde.start));
    setVerlauf([]);
  };

  const gleichzeitig = runde.stufe === 1;
  const braucheWerte = (runde.art === "eindeutig" && (gleichzeitig || art === "eindeutig")) || (runde.art === "unendlich" && art === "unendlich");

  const leseZeile = () => {
    if (aus) return;
    const a = leseZahl(lesen[0]), b = leseZahl(lesen[1]);
    if (a == null || b == null) { r.info("Trage zwei Zahlen ein: den Faktor vor z und die rechte Seite von Zeile III."); return; }
    if (a !== m[2][2] || b !== m[2][3]) { r.info("Lies die Zahlen von Zeile III noch einmal ab: Faktor vor z, dann die Zahl rechts vom Strich."); return; }
    setZeile3(true);
    r.gut(`Zeile III lautet ${zahl(a)} · z = ${zahl(b)}.`);
  };

  const waehleArt = (x: Art) => {
    if (aus) return;
    if (x !== runde.art) { r.falsch(artHinweis(runde, x, m)); return; }
    if (x === "eindeutig") { setArt(x); r.gut("Richtig, genau eine Lösung."); return; }
    if (x === "unendlich") { setArt(x); r.gut("Richtig, unendlich viele Lösungen."); return; }
    r.richtig(x === "keine" ? "Richtig: Die letzte Zeile ist ein Widerspruch." : "Richtig: Eine Gleichung fällt weg, eine Unbekannte bleibt frei.");
  };

  const pruefeWerte = () => {
    if (aus) return;
    const zs = werte.map(leseZahl);
    // ganze Zahlen
    if (zs.some((z) => z == null || !Number.isInteger(z))) { r.info("Trage für x, y und z je eine ganze Zahl ein."); return; }
    const [x, y, z] = zs as number[];
    if (runde.art === "unendlich") {
      const schlecht = runde.start.findIndex((zl) => zl[0] * x + zl[1] * y + zl[2] * z !== zl[3]);
      if (schlecht < 0) { r.richtig("Richtig, deine Werte erfüllen alle drei Gleichungen. Es gibt unendlich viele solche Lösungen."); return; }
      r.falsch(`Deine Werte passen nicht in Zeile ${zeilenName(schlecht)} des Starts. Nutze die letzte Zeile der Stufenform: Eine Unbekannte darfst du frei wählen.`);
      return;
    }
    const [lx, ly, lz] = runde.loesung!;
    if (x === lx && y === ly && z === lz) { r.richtig(`Richtig, die Probe stimmt. Gelöst in ${zuege} ${zuege === 1 ? "Zug" : "Zügen"}.`); return; }
    const falsch = runde.start.findIndex((zl) => zl[0] * x + zl[1] * y + zl[2] * z !== zl[3]);
    const zl = runde.start[falsch];
    r.falsch(`Setze deine Werte in Zeile ${zeilenName(falsch)} des Starts ein. Links kommt ${zahl(zl[0] * x + zl[1] * y + zl[2] * z)} heraus, rechts steht ${zahl(zl[3])}. Löse von unten nach oben.`);
  };

  return (
    <>
      <Auftrag
        angaben={umformen ? `Faktoren von −${MAX_FAKTOR} bis ${MAX_FAKTOR}.` : undefined}
        kennzahl={<span aria-live="polite">Züge: <strong>{zuege}</strong> von {runde.budget}</span>}
      >
        {umformen
          ? "Bringe das System in Stufenform."
          : gleichzeitig
            ? "Löse das System von unten nach oben."
            : art === "eindeutig" && runde.art === "eindeutig"
              ? "Genau eine Lösung. Bestimme sie von unten nach oben."
              : art === "unendlich" && runde.art === "unendlich"
              ? "Unendlich viele Lösungen. Gib eine davon an."
              : zeile3 ? "Was sagt Zeile III über die Lösungsmenge?" : "Lies zuerst die letzte Zeile als Gleichung."}
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="gw-bereich">
        <div className="gw-links">
          <Schema m={m} />
        </div>
        {umformen ? (
          <div className="gw-steuer">
            <div className="gw-zeile-z"><span className="gw-label">Ersetze Zeile</span><Zeilenwahl wert={ziel} onWert={setZiel} aus={aus} name="Zeile, die ersetzt wird" /></div>
            <div className="gw-zeile-z">
              <span className="gw-label">durch</span>
              <Zaehler wert={a} name="Faktor a" onWert={setA} aus={aus} />
              <span className="gw-mal">· Zeile {zeilenName(ziel)} +</span>
            </div>
            <div className="gw-zeile-z">
              <Zaehler wert={b} name="Faktor b" onWert={setB} aus={aus} />
              <span className="gw-mal">· Zeile</span>
              <Zeilenwahl wert={quelle} onWert={setQuelle} aus={aus} name="zweite Zeile" />
            </div>
            <p className="gw-vorschau" aria-live="polite">
              {runde.stufe === 3
                ? "Die neue Zeile siehst du erst nach „Rechnen“. Überlege vorher, welche Zahl null wird."
                : vorschau ? <>Neue Zeile {zeilenName(ziel)}: <strong>{gleichungText(vorschau)}</strong></> : veraendert ? " " : "Wähle die Faktoren. Dann steht hier die neue Zeile."}
            </p>
          </div>
        ) : (
          <div className="gw-steuer">
            {!gleichzeitig && art === null && !zeile3 && (
              <div className="sm-eingabe gw-loesung">
                <label><input inputMode="text" value={lesen[0]} disabled={aus} aria-label="Faktor vor z in Zeile III" onChange={(e) => setLesen([e.target.value, lesen[1]])} /> · z =</label>
                <label><input inputMode="text" value={lesen[1]} disabled={aus} aria-label="Rechte Seite von Zeile III" onChange={(e) => setLesen([lesen[0], e.target.value])} onKeyDown={(e) => { if (e.key === "Enter") leseZeile(); }} /></label>
              </div>
            )}
            {!gleichzeitig && art === null && zeile3 && (
              <div className="gw-arten" role="group" aria-label="Lösungsmenge">
                {(Object.keys(ARTEN) as Art[]).map((x) => (
                  <button key={x} type="button" className="button sm-knopf gw-art" disabled={aus} onClick={() => waehleArt(x)}>{ARTEN[x]}</button>
                ))}
              </div>
            )}
            {braucheWerte && (
              <div className="sm-eingabe gw-loesung">
                {["x", "y", "z"].map((n, i) => (
                  <label key={n}>{n} = <input inputMode="text" value={werte[i]} disabled={aus} aria-label={`Wert für ${n}`}
                    onChange={(e) => setWerte((w) => w.map((t, k) => (k === i ? e.target.value : t)))}
                    onKeyDown={(e) => { if (e.key === "Enter") pruefeWerte(); }} /></label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <Knopfleiste>
        {umformen && <button type="button" className="button" disabled={aus || verlauf.length === 0} onClick={zurueck}><Undo2 size={18} aria-hidden="true" /> Rückgängig</button>}
        {umformen && <button type="button" className="button" disabled={aus || verlauf.length === 0} onClick={neu}><RotateCcw size={18} aria-hidden="true" /> Neu beginnen</button>}
        {umformen && <button type="button" className="button" disabled={aus} onClick={tauschen}>Zeilen {zeilenName(ziel)} und {zeilenName(quelle)} tauschen</button>}
        {umformen && <button type="button" className="button primary" disabled={aus} onClick={anwenden}>Rechnen</button>}
        {!umformen && !gleichzeitig && art === null && !zeile3 && <button type="button" className="button primary" disabled={aus} onClick={leseZeile}>Weiter</button>}
        {!umformen && braucheWerte && <button type="button" className="button primary" disabled={aus} onClick={pruefeWerte}>Prüfen</button>}
      </Knopfleiste>
    </>
  );
}

export function GaussWerkstatt({ stufe, onFertig }: SoloProps) {
  const cfg = GAUSS_STUFEN[stufe];
  const runden = useMemo(() => {
    const rnd = zufall();
    return gaussArten(stufe, rnd).slice(0, cfg.runden).map((art) => gaussRunde(stufe, rnd, art));
  }, [stufe, cfg.runden]);
  const r = useRunden({ runden: cfg.runden, fehler: cfg.fehler, onFertig, pause: 2200 });
  const runde = runden[Math.min(r.runde, runden.length - 1)];
  return (
    <div className="gw">
      <RundenKopf r={r} />
      <Rechenfeld key={r.runde} runde={runde} r={r} />
    </div>
  );
}
