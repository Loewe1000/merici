// Spielbaustein Bingo (Oberfläche). Regeln und Karten: ../bingo.ts. Eine Stufe besteht aus einer oder mehreren Karten.
// Nacheinander erscheint eine Aufgabe, das Kind tippt das Feld mit dem Ergebnis an
// oder „Nicht auf meiner Karte“. Eine falsche Antwort kostet ein Herz
// und bekommt einen Denkanstoß (ohne Lösung). Ist die verlangte Reihe voll, wird sie hervorgehoben und die nächste Karte kommt.
import { useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { RichText } from "../../ui/content/richText";
import { alleReihen, aufgabenFolge, volleReihen, type BingoKarte } from "../bingo";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zufall } from "./runden";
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
  const [abgelehnt, setAbgelehnt] = useState(false);
  const n = karte.groesse;
  const aufgabe = folge[Math.min(nr, folge.length - 1)];
  const reihen = volleReihen(markiert, n);
  const imBingo = new Set(reihen.length >= karte.reihen ? reihen.flat() : []);
  const gesperrt = r.wartet || r.vorbei;
  const bingo = reihen.length >= karte.reihen;
  // so viele Felder fehlen noch bis zum Ziel (bei zwei Reihen zählen gemeinsame Felder einmal)
  const fehlt = (() => {
    const offen = alleReihen(n).map((z) => z.filter((i) => !markiert.has(i))).filter((z) => z.length);
    const noetig = karte.reihen - reihen.length;
    if (noetig <= 0) return 0;
    if (noetig === 1) return Math.min(...offen.map((z) => z.length));
    return Math.min(...offen.flatMap((a, i) => offen.slice(i + 1).map((b) => new Set([...a, ...b]).size)));
  })();
  const weiter = () => { setNr(nr + 1); setVersucht(new Set()); setAbgelehnt(false); };
  const lob = aufgabe.lob ? " " + aufgabe.lob : "";

  const nichtDabei = () => {
    if (gesperrt) return;
    if (!karte.felder.some((f) => f.id === aufgabe.ziel)) {
      weiter();
      r.gut("Richtig, nicht auf deiner Karte." + lob);
    } else if (abgelehnt) {
      r.info("Das hast du schon probiert. Ein Feld passt.");
    } else {
      setAbgelehnt(true);
      r.falsch("Doch, ein Feld auf deiner Karte passt. Rechne noch einmal.");
    }
  };

  const tippe = (i: number) => {
    if (gesperrt) return;
    if (markiert.has(i)) { r.info("Dieses Feld ist schon markiert."); return; }
    if (versucht.has(i)) { r.info("Dieses Feld hast du schon probiert."); return; }
    const feld = karte.felder[i];
    if (feld.id === aufgabe.ziel) {
      const neu = new Set(markiert).add(i);
      setMarkiert(neu);
      const fertig = volleReihen(neu, n).length >= karte.reihen;
      if (fertig) {
        const text = karte.reihen > 1 ? "Bingo! Zwei Reihen sind voll." : "Bingo! Die Reihe ist voll.";
        r.richtig(text + lob);
      } else {
        weiter();
        const zweite = karte.reihen > 1 && reihen.length === 0 && volleReihen(neu, n).length === 1;
        r.gut((zweite ? "Richtig! Eine Reihe ist voll, eine fehlt noch." : "Richtig!") + lob);
      }
    } else {
      const text = aufgabe.hinweise[feld.id] ?? aufgabe.allgemein;
      setVersucht(new Set(versucht).add(i));
      r.falsch(text);
    }
  };

  return (
    <>
      <Auftrag angaben={bingo ? undefined : angabe} kennzahl={bingo ? undefined : <>Noch <strong>{fehlt}</strong> {fehlt === 1 ? "Feld" : "Felder"} bis Bingo</>}>
        {bingo ? "Bingo!" : <RichText text={aufgabe.text} fractions />}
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
      <Knopfleiste>
        <button type="button" className="bingo-niete" onClick={nichtDabei} disabled={gesperrt}>Nicht auf meiner Karte</button>
      </Knopfleiste>
    </>
  );
}
