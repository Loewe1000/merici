// Format P (Programmieren) in der Codierwerkstatt: ein Python-Editor (derselbe wie im Kurs) mit der Welt der Aufgabe,
// geprüft im Browser mit der Kurs-Engine (derselbe Interpreter, dieselben Randfälle wie im Kurs). Der Lauf wird Schritt für
// Schritt auf der Schalterreihe (Welt „kodier“) oder an der Ausgabe (Welt „werkstatt“) abgespielt. Wie bei den anderen
// Formaten zählt jede Prüfung als Versuch; ein Schreibfehler im Programm zählt nicht: Er wird nur gemeldet.
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Play } from "lucide-react";
import type { AufgabeP, Pruefung } from "../../../content/kodier/aufgaben";
import { aufgabeTask } from "../../../content/kodier/programm";
import { hexProgrammHinweis } from "../../../content/kodier/hexPruefen";
import { CodeError, fromCode } from "@schule/kurse/src/course/code";
import { evaluateProgram, type WorldState } from "@schule/kurse/src/course/engine";
import { kodier, type KodierState } from "@schule/kurse/src/course/universes/kodier";
import type { WerkstattState } from "@schule/kurse/src/course/universes/werkstatt";
import SchalterReihe from "./SchalterReihe";
import { DatenKarte } from "./Codebuch";
import "./kodier.css";
import "./programm.css";

const CodeEditor = lazy(() => import("@schule/kurse/src/ui/course/CodeEditor"));

const reduzierteBewegung = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const bitsLinks = (zustand: unknown, stellen: number): number[] =>
  [...((zustand as KodierState | undefined)?.bits ?? new Array(stellen).fill(0))].reverse();

const zeileVon = (id: string | undefined): number | null => (id?.startsWith("line:") ? Number(id.slice(5)) : null);

export interface KodierProgrammProps {
  aufgabe: AufgabeP;
  /** der Quelltext (der Entwurf lebt in der Runde) */
  code: string;
  onCode: (code: string) => void;
  /** Rückschau oder schon abgeschlossen: nur ansehen */
  gesperrt: boolean;
  /** Das Ergebnis eines Laufs: zählt als Versuch */
  onPruefung: (pruefung: Pruefung) => void;
  /** Ein Schreibfehler im Programm: kein Versuch, nur ein Hinweis */
  onHinweis: (text: string) => void;
}

export default function KodierProgramm({ aufgabe, code, onCode, gesperrt, onPruefung, onHinweis }: KodierProgrammProps) {
  const task = useMemo(() => aufgabeTask(aufgabe), [aufgabe]);
  const werkstatt = aufgabe.welt === "werkstatt";
  // Codebuch- und Verdoppeln-Aufgaben (Unbekannte Kodierungen): Daten der Runde sichtbar, Probelauf, Laufzeitfehler zählen nicht
  const ck = werkstatt && aufgabe.id.startsWith("ck");
  const ckSetup = (aufgabe.setup ?? {}) as { art?: string; code?: string; klar?: string; codeAlphabet?: string; zielText?: string };
  const [fertig, setFertig] = useState(false);
  const [probe, setProbe] = useState("");
  const [bits, setBits] = useState<number[]>(() =>
    task && !werkstatt ? bitsLinks(kodier.create(task.universeSetup as never), aufgabe.stellen) : [],
  );
  const [ausgabe, setAusgabe] = useState("");
  const [zeile, setZeile] = useState<number | null>(null);
  const [meldung, setMeldung] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearInterval(timer.current), []);

  const zeige = (zustand: WorldState | undefined) => {
    if (!zustand) return;
    if (werkstatt) setAusgabe((zustand.universe as WerkstattState | undefined)?.ausgabe ?? "");
    else if (zustand.universe) setBits(bitsLinks(zustand.universe, aufgabe.stellen));
    setZeile(zeileVon(zustand.activeId));
  };

  const ausfuehren = (zaehlt = true) => {
    if (!task || laeuft || gesperrt) return;
    window.clearInterval(timer.current);
    let spur: WorldState[] = [];
    let status = "";
    let text = "";
    let laufzeitfehler = false;
    try {
      const auswertung = evaluateProgram(task, fromCode(code, "python", task));
      const erste = auswertung.results[0];
      spur = erste?.trace ?? [];
      if (!spur.length && erste) spur = [erste.result];
      status = auswertung.status;
      // Ein Fehler beim Ablauf (zum Beispiel ein Text, wo eine Zahl gebraucht wird) ist kein falsches Ergebnis: kein Versuch
      const misslungen = auswertung.results.find((r) => r.result.status !== "success");
      laufzeitfehler = ck && !!misslungen?.result.error && !["goal", "carrot_crushed"].includes(misslungen.result.error.code);
      text = auswertung.message || erste?.result.message || "";
      // Nur die Schritte zeigen, bei denen sich die Welt ändert, sonst dauert der Lauf zu lang.
      const gleich = (a?: WorldState, b?: WorldState) => JSON.stringify(a?.universe) === JSON.stringify(b?.universe);
      const geaendert = spur.filter((z, i) => i === 0 || !gleich(z, spur[i - 1]));
      const letzter = spur[spur.length - 1];
      spur = gleich(geaendert[geaendert.length - 1], letzter) ? geaendert : [...geaendert, letzter];
    } catch (fehler) {
      const t = fehler instanceof CodeError || fehler instanceof Error ? fehler.message : String(fehler);
      setMeldung(t);
      onHinweis(t);
      return;
    }
    setMeldung("");
    if (reduzierteBewegung()) spur = spur.slice(-1);
    setLaeuft(true);
    let i = 0;
    const schritt = () => {
      zeige(spur[Math.min(i, spur.length - 1)]);
      i++;
      if (i < spur.length) return;
      window.clearInterval(timer.current);
      setLaeuft(false);
      setZeile(null);
      const letzte = spur[spur.length - 1];
      if (!zaehlt) {
        const fehler = laufzeitfehler ? text || letzte?.error?.message || "" : "";
        setMeldung(fehler);
        setProbe(fehler ? "" : "Probelauf fertig. Das zählt nicht als Versuch.");
        return;
      }
      setProbe("");
      if (status === "success") {
        if (ck) setFertig(true);
        onPruefung({ richtig: true });
      } else if (laufzeitfehler) {
        const grund = text || letzte?.error?.message || "";
        setMeldung(grund);
        onHinweis(`${grund} Das zählt nicht als Versuch.`);
      } else {
        let grund = text || letzte?.error?.message || letzte?.message || "";
        // Häufigster Grund für eine Schleife ohne Ende: eine ungerade Zahl wird mit / geteilt und wird zur Kommazahl
        if (/Programmschritten wurde angehalten/.test(grund) && !/Kommazahl/.test(grund))
          grund += " Tipp: Teilst du eine ungerade Zahl mit / durch 2, entsteht eine Kommazahl und die Zahl wird nie genau 0. Ziehe vorher den Rest ab.";
        grund = hexProgrammHinweis(aufgabe.id, grund);
        setMeldung(grund);
        onPruefung({ richtig: false, fehlercode: "programm", hinweis: grund });
      }
    };
    schritt();
    if (spur.length > 1) timer.current = window.setInterval(schritt, 320);
  };

  const hilfe = werkstatt ? (
    <ul>
      <li><code>gib_aus(text)</code> setzt die Ausgabe.</li>
      <li><code>length(text)</code> zählt die Zeichen; <code>text_part(text, von, bis)</code> holt den Bereich von <code>von</code> bis <code>bis</code>.</li>
      <li><code>number(text)</code> macht aus einem Zeichen eine Zahl.</li>
      {(aufgabe.setup as { art?: string } | undefined)?.art === "hex" ? (
        <>
          <li><code>target_value()</code> liefert die Zielzahl.</li>
          <li><code>zahl % 16</code> ist der Rest der Division durch 16.</li>
          <li><code>/</code> teilt genau und liefert auch Kommazahlen, ein <code>//</code> gibt es nicht. Ganzzahlig teilen: <code>(zahl - zahl % 16) / 16</code>.</li>
          <li>Mit <code>text_part(text, von, bis)</code> beginnt die Zählung bei 0 und das Ende zählt nicht mit: <code>text_part("ABC", 1, 2)</code> ergibt B. <code>+</code> hängt zwei Texte aneinander.</li>
        </>
      ) : (aufgabe.setup as { art?: string } | undefined)?.art === "codebuch" ? (
        <>
          <li><code>klar_buchstaben()</code> liefert das Klar-Alphabet, <code>code_buchstaben()</code> das Code-Alphabet. An Stelle k im Code-Alphabet steht der Code für den Buchstaben an Stelle k im Klar-Alphabet.</li>
          <li><code>code()</code> liefert den Code, der decodiert werden soll.</li>
          <li><code>for i in range(length(text)):</code> läuft über alle Stellen von 0 bis zur letzten. Der eingerückte Block darunter wird jedes Mal ausgeführt.</li>
          <li><code>if a == b:</code> prüft, ob zwei Dinge gleich sind. <code>wort = wort + zeichen</code> hängt ein Zeichen an einen Text.</li>
        </>
      ) : (aufgabe.setup as { art?: string } | undefined)?.art === "alphabetnummer" ? (
        <>
          <li><code>klar_buchstaben()</code> liefert das Alphabet, <code>code()</code> den Code aus Päckchen mit zwei Ziffern.</li>
          <li><code>text_part(codetext, 2 * i, 2 * i + 2)</code> holt das Päckchen <code>i</code>. <code>number(...)</code> macht daraus eine Zahl.</li>
          <li>Das Zählen beginnt bei 0: Der Buchstabe mit Nummer 1 steht an Stelle 0 im Alphabet.</li>
          <li><code>for i in range(zahl):</code> wiederholt den eingerückten Block für <code>i</code> von 0 bis <code>zahl - 1</code>. <code>wort = wort + zeichen</code> hängt ein Zeichen an einen Text.</li>
        </>
      ) : (
        <>
          <li><code>code()</code> liefert die Ziffernfolge als Text.</li>
          <li>Es gibt keinen Befehl, der eine Zahl in einen Text verwandelt. Hole die Ziffer mit <code>text_part("0123456789", h, h + 1)</code> aus dem Text.</li>
          <li><code>for i in range(length(text)):</code> läuft über alle Stellen von 0 bis zur letzten. <code>ergebnis = ergebnis + zeichen</code> hängt ein Zeichen an einen Text.</li>
        </>
      )}
    </ul>
  ) : (
    <ul>
      <li><code>ziel_zahl()</code> liefert die Zielzahl.</li>
      <li><code>schalte(stelle)</code> schaltet eine Stelle um; Stelle 0 ist ganz rechts.</li>
      <li>Erlaubt sind <code>while</code>, <code>if</code>, <code>%</code> (Rest), <code>+</code>, <code>-</code>, <code>*</code> und <code>/</code>. Ein <code>for</code>, ein <code>//</code> und ein <code>**</code> gibt es hier nicht.</li>
    </ul>
  );

  if (!task) return <p className="kd-programm__fehler" role="alert">Diese Aufgabe gibt es nicht mehr.</p>;
  return (
    <div className="kd-comp kd-programm">
      <div className="kd-programm__buehne">
        {werkstatt ? (
          <div className="kd-werkstatt-ausgabe" role="status" aria-live="polite">
            <span className="kd-werkstatt-ausgabe__label">Ausgabe</span>
            <strong className="kd-werkstatt-ausgabe__wert kd-num">{ausgabe || "leer"}</strong>
          </div>
        ) : (
          <SchalterReihe bits={bits} ziel={aufgabe.ziel} zeigeSumme beschriftung="Schalterreihe des Programms" />
        )}
      </div>
      {ck && ckSetup.code !== undefined && (
        <DatenKarte
          art={ckSetup.art === "codebuch" ? "codebuch" : ckSetup.art === "alphabetnummer" ? "alphabetnummer" : "verdoppeln"}
          code={ckSetup.code}
          klar={ckSetup.klar}
          codeAlphabet={ckSetup.codeAlphabet}
          botschaft={fertig ? ckSetup.zielText : undefined}
        />
      )}
      <details className="kd-programm__hilfe">
        <summary>Befehle und Sensoren</summary>
        {hilfe}
      </details>
      <div
        className="kd-programm__editor"
        role="group"
        aria-label="Dein Programm (Python)"
        style={{ "--zeilen": Math.max(6, code.split("\n").length + 2) } as CSSProperties}
      >
        <Suspense fallback={<div className="text-editor" role="status">Editor lädt …</div>}>
          <CodeEditor
            task={task}
            language="python"
            value={code}
            disabled={gesperrt || laeuft}
            activeLine={zeile}
            onChange={onCode}
          />
        </Suspense>
      </div>
      <div className="kd-programm__leiste">
        <button type="button" className="kd-knopf" onClick={() => ausfuehren()} disabled={laeuft || gesperrt}>
          <Play size={16} aria-hidden="true" /> Ausführen und prüfen
        </button>
        {ck && (
          <button type="button" className="kd-knopf kd-knopf--leise" onClick={() => ausfuehren(false)} disabled={laeuft || gesperrt}>
            Nur ausprobieren
          </button>
        )}
        <span className="kd-klein">
          {ck
            ? "Einrücken: 4 Leerzeichen. Nur „Ausführen und prüfen“ zählt als Versuch."
            : "Einrücken: 4 Leerzeichen. Der Lauf zählt als Versuch, ein Schreibfehler nicht."}
        </span>
      </div>
      {probe && !meldung && <p className="kd-klein" role="status">{probe}</p>}
      {meldung && <p className="kd-programm__fehler" role="alert">{meldung}</p>}
    </div>
  );
}
