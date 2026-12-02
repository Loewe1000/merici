// Spielbaustein Bingo (Oberfläche). Regeln und Karten: ../bingo.ts. Eine Stufe besteht aus einer oder mehreren Karten.
// Nacheinander erscheint eine Aufgabe, das Kind tippt das Feld mit dem Ergebnis an. Ein falsches Feld kostet ein Herz
// und bekommt einen Denkanstoß (ohne Lösung). Ist die verlangte Reihe voll, wird sie hervorgehoben und die nächste Karte kommt.
import { useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import { aufgabenFolge, volleReihen, type BingoKarte } from "../bingo";
import { Auftrag, Rueckmeldung, RundenKopf, useRunden, zufall } from "./runden";
import "./bingo.css";

export interface BingoSpielProps {
  /** Karte für die Runde (nur der Zufall wird übergeben, die Stufe kennt der Aufrufer) */
  erzeuge: (rnd: () => number) => BingoKarte;
  /** Zahl der Karten bis „geschafft“ */
  karten: number;
  /** erlaubte Fehler */
  fehler?: number;
  /** Kurze Angabe unter der Aufgabe, nur wenn sie für jede Aufgabe gilt, z. B. „Kürze das Ergebnis.“ */
  angabe?: string;
  onFertig: (geschafft: boolean) => void;
}

export function BingoSpiel({ erzeuge, karten, fehler = 3, angabe, onFertig }: BingoSpielProps) {
  const r = useRunden({ runden: karten, fehler, onFertig, pause: 2200 });
  const rnd = useRef(zufall());
  return (
    <div className="bingo">
      <RundenKopf r={r} />
      <BingoKarteAnsicht key={r.runde} erzeuge={erzeuge} rnd={rnd.current} r={r} angabe={angabe} />
    </div>
  );
}

function BingoKarteAnsicht({ erzeuge, rnd, r, angabe }: {
  erzeuge: BingoSpielProps["erzeuge"]; rnd: () => number; r: ReturnType<typeof useRunden>; angabe?: string;
}) {
  const karte = useMemo(() => erzeuge(rnd), [erzeuge, rnd]);
  const folge = useMemo(() => aufgabenFolge(karte, rnd), [karte, rnd]);
  const [nr, setNr] = useState(0);
  const [markiert, setMarkiert] = useState<ReadonlySet<number>>(new Set());
  const [versucht, setVersucht] = useState<ReadonlySet<number>>(new Set());
  const n = karte.groesse;
  const aufgabe = folge[Math.min(nr, folge.length - 1)];
  const reihen = volleReihen(markiert, n);
  const imBingo = new Set(reihen.length >= karte.reihen ? reihen.flat() : []);
  const gesperrt = r.wartet || r.vorbei;

  const tippe = (i: number) => {
    if (gesperrt) return;
    if (markiert.has(i)) { r.info("Dieses Feld ist schon markiert."); return; }
    if (versucht.has(i)) { r.info("Dieses Feld hast du schon probiert."); return; }
    const feld = karte.felder[i];
    if (feld.id === aufgabe.ziel) {
      const neu = new Set(markiert).add(i);
      setMarkiert(neu);
      setVersucht(new Set());
      const fertig = volleReihen(neu, n).length >= karte.reihen;
      if (fertig) {
        const text = karte.reihen > 1 ? "Bingo! Zwei Reihen sind voll." : "Bingo! Die Reihe ist voll.";
        r.richtig(text);
      } else {
        setNr(nr + 1);
        const zweite = karte.reihen > 1 && volleReihen(neu, n).length === 1;
        r.gut(zweite ? "Richtig! Eine Reihe ist voll, eine fehlt noch." : "Richtig!");
      }
    } else {
      const text = aufgabe.hinweise[feld.id] ?? aufgabe.allgemein;
      setVersucht(new Set(versucht).add(i));
      r.falsch(text);
    }
  };

  return (
    <>
      <Auftrag angaben={angabe} kennzahl={<>Reihen: <strong>{Math.min(reihen.length, karte.reihen)}</strong> von {karte.reihen}</>}>
        <RichText text={aufgabe.text} fractions />
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className={"bingo-karte g" + n} role="group" aria-label="Bingo-Karte">
        {karte.felder.map((f, i) => {
          const cls = "bingo-feld" + (markiert.has(i) ? " markiert" : "") + (imBingo.has(i) ? " reihe" : "") + (versucht.has(i) ? " falsch" : "");
          return (
            <button key={f.id} type="button" className={cls} onClick={() => tippe(i)}
              aria-label={`${f.anzeige}${markiert.has(i) ? ", markiert" : versucht.has(i) ? ", falsch" : ""}`}
              aria-disabled={gesperrt || markiert.has(i) || versucht.has(i)}>
              <span className="bingo-wert"><RichText text={f.anzeige} fractions /></span>
              {markiert.has(i) && <Check className="bingo-haken" size={22} aria-hidden="true" />}
              {versucht.has(i) && <X className="bingo-kreuz" size={22} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </>
  );
}
