import type { Anzeige } from "../../../content/kodier/aufgaben";
import { Farbfeld } from "./Farbe";
import { MorseAnzeige } from "./Morse";
import { BrailleZeile } from "./BrailleZelle";
import WinkerFigur from "./WinkerFigur";
import { CodebuchAnzeige } from "./Codebuch";
import Pixelraster, { BitStrom, standardZelle } from "./Pixelraster";
import Strichcode from "./Strichcode";
import ProgrammText from "./ProgrammText";
import Struktogramm from "./Struktogramm";
import TabelleAnzeige from "./TabelleAnzeige";
import GraphAnzeige from "./GraphAnzeige";
import DiagrammAnzeige from "./DiagrammAnzeige";
import FreimaurerZeichen, { FreimaurerTafel } from "./Freimaurer";
import { lazy, Suspense } from "react";
import { liesCodebuch } from "../../../content/kodier/unbekannteHilfen";
import "./kodier.css";

/** Programm mit Welt: lädt erst, wenn die Anzeige vorkommt (Blöcke laden noch einmal getrennt, siehe ProgrammWelt) */
const ProgrammWelt = lazy(() => import("./ProgrammWelt"));

/** Wählt das passende Darstellungshilfsmittel für das, was man sich ansieht. */
export default function AnzeigeBild({ anzeige, klein, ohneNummern }: { anzeige: Anzeige; klein?: boolean; ohneNummern?: boolean }) {
  switch (anzeige.art) {
    case "text": {
      // Ein Codebuch (Unbekannte Kodierungen) wird als Tabelle gezeigt
      const buch = liesCodebuch(anzeige.text);
      if (buch) return <CodebuchAnzeige eintraege={buch.eintraege} code={buch.code} wort={buch.wort} />;
      // Der Text einer Bilddatei (PBM) steht in Schreibmaschinenschrift, Zeile für Zeile
      if (/^P1\n/.test(anzeige.text))
        return (
          <pre className="kd-datei kd-num" aria-label={`Dateitext: ${anzeige.text.replace(/\n/g, ", ")}`}>
            {anzeige.text}
          </pre>
        );
      // Ein Hex-Dump (ASCII mit Hex): die Bytes einer Datei in Zeilen, in Schreibmaschinenschrift
      if (/^Hex-Dump\n/.test(anzeige.text)) {
        const zeilen = anzeige.text.split("\n").slice(1);
        return (
          <pre className="kd-datei kd-num" aria-label={`Hex-Dump, ${zeilen.map((z, i) => `Zeile ${i + 1}: ${z}`).join(", ")}`}>
            {zeilen.join("\n")}
          </pre>
        );
      }
      // „Bild: 115 Pixel breit, 70 Pixel hoch“ als beschrifteter Rahmen im Seitenverhältnis des Bildes
      const groesse = /^Bild: (\d+) Pixel breit, (\d+) Pixel hoch$/.exec(anzeige.text);
      if (groesse) return <BildMasse breite={Number(groesse[1])} hoehe={Number(groesse[2])} />;
      // Ein Hex-Farbcode steht in Festschrift, damit 0 und O nicht verwechselt werden
      const hexCode = /^Hex-Code (#[0-9A-Fa-f]{6})$/.exec(anzeige.text);
      if (hexCode)
        return (
          <span className="kd-anzeige-hex" role="img" aria-label={`Hex-Code ${hexCode[1]}`}>
            <span className="kd-anzeige-hex__label" aria-hidden="true">Hex-Code</span>
            <span className="kd-anzeige-hex__wert kd-num" aria-hidden="true">{hexCode[1]}</span>
          </span>
        );
      // Die drei Lampen des RGB-Modells: drei Lichtkreise mit Namen, einzeln und ohne Mischung
      if (anzeige.text === "Drei Lampen: Rot, Grün, Blau")
        return (
          <span className="kd-anzeige-lampen" role="img" aria-label={anzeige.text}>
            {(["rot", "gruen", "blau"] as const).map((k, i) => (
              <span key={k} className="kd-anzeige-lampen__lampe" aria-hidden="true">
                <span className="kd-anzeige-lampen__kreis" data-kanal={k} />
                <span>{["Rot", "Grün", "Blau"][i]}</span>
              </span>
            ))}
          </span>
        );
      // Farbnamen („Namen: Rot, Blau“): ruhige Chips statt einer fetten Zeile
      const farbNamen = /^Namen: (.+)$/.exec(anzeige.text);
      if (farbNamen)
        return (
          <span className="kd-anzeige-namen" role="group" aria-label={anzeige.text}>
            <span className="kd-anzeige-namen__vor" aria-hidden="true">Namen:</span>
            {farbNamen[1].split(",").map((n, i) => (
              <span key={i} className="kd-anzeige-namen__chip" aria-hidden="true">{n.trim()}</span>
            ))}
          </span>
        );
      // Bitgruppen („Empfangen: 111 000 011“): jede Gruppe ein Block, der nie getrennt wird, mittig
      const gruppen = /^([^\d\n]+: )((?:[01]{2,} )+[01]{2,})$/.exec(anzeige.text);
      if (gruppen)
        return (
          <span className="kd-anzeige-text kd-num kd-gruppen" aria-label={anzeige.text}>
            <span className="kd-gruppen__label" aria-hidden="true">{gruppen[1]}</span>
            {gruppen[2].split(" ").map((g, i) => (
              <span key={i} className="kd-gruppen__block" aria-hidden="true">{g}</span>
            ))}
          </span>
        );
      // Zahlencode („Code: 4-18-1-3-8-5“): groß, eine Zahl je Kachel, alle Striche gleich
      const zahlenCode = /^(Code: )(\d{1,2}(?:-\d{1,2}){2,})$/.exec(anzeige.text);
      if (zahlenCode) {
        const zahlen = zahlenCode[2].split("-");
        return (
          <span className="kd-anzeige-text kd-num kd-gruppen kd-gruppen--gross" aria-label={anzeige.text}>
            <span className="kd-gruppen__label" aria-hidden="true">{zahlenCode[1]}</span>
            {zahlen.map((g, i) => (
              <span key={i} className="kd-gruppen__paar" aria-hidden="true">
                <span className="kd-gruppen__block">{g}</span>
                {i < zahlen.length - 1 && <span className="kd-gruppen__strich">-</span>}
              </span>
            ))}
          </span>
        );
      }
      // Ziffernfolge ohne Striche („Code: 20011426“): groß und gleichmäßig, genau wie im Text
      if (/^Code: \d{4,}$/.test(anzeige.text))
        return (
          <span className="kd-anzeige-text kd-num kd-ziffern-gross" aria-label={anzeige.text}>
            <span className="kd-ziffern-gross__label" aria-hidden="true">Code:</span>
            <span aria-hidden="true">{anzeige.text.slice(6)}</span>
          </span>
        );
      return <span className="kd-anzeige-text kd-num">{anzeige.text}</span>;
    }
    case "morse":
      return <MorseAnzeige code={anzeige.code} kopf={anzeige.kopf} klein={klein} />;
    case "braille":
      return <BrailleZeile folge={anzeige.folge} breite={klein ? 34 : anzeige.folge.length === 1 ? 140 : 52} zeigeNummern={ohneNummern ? false : anzeige.nummern} />;
    case "winker":
      return (
        <span className="kd-winker-folge" data-n={klein ? undefined : anzeige.folge.length} role="group" aria-label={`Winkeralphabet, ${anzeige.folge.length} Zeichen von links nach rechts`}>
          {anzeige.folge.map(([l, r], i) => {
            // Beide Arme unten sind die Pause zwischen zwei Wörtern: Sie heißt „Pause“ und zählt nicht mit
            const pause = l === 0 && r === 0;
            const nummer = anzeige.folge.slice(0, i + 1).filter(([pl, pr]) => !(pl === 0 && pr === 0)).length;
            return (
              <figure key={i} className="kd-winker-folge__zelle">
                <WinkerFigur links={l} rechts={r} breite={klein ? 112 : 170} schlicht beschriftung={pause ? "Pause" : `Zeichen ${nummer}`} />
                {anzeige.folge.length > 1 && <figcaption className="kd-winker-folge__nummer" aria-hidden="true">{pause ? "Pause" : nummer}</figcaption>}
              </figure>
            );
          })}
        </span>
      );
    case "farbe":
      // Mit Namen zeigt die Fläche nur den Namen: So verrät sie keine Zahlen, die als Antwort gesucht sind.
      return <Farbfeld rgb={anzeige.rgb} name={anzeige.name} zeigeZahlen={anzeige.zeigeZahlen ?? anzeige.name === undefined} />;
    case "bits":
      return <span className="kd-anzeige-text kd-num">{anzeige.bits.join("")}</span>;
    case "raster": {
      const r = anzeige.raster;
      // in Karten (klein) und bei vielen Pixeln kleinere Zellen: das Bild bleibt auf dem Handy in der Spalte
      const zelle = klein || anzeige.beschriftung ? Math.max(8, Math.min(22, Math.floor(240 / Math.max(r.breite, r.hoehe)))) : undefined;
      const bild = <Pixelraster {...r} bits={anzeige.bits} nummern={anzeige.nummern} zellen={zelle ?? (r.hoehe === 1 && r.breite <= 6 ? 56 : standardZelle(r.breite, false))} />;
      return anzeige.beschriftung ? (
        <span className="kd-px-karte">
          {bild}
          <span className="kd-px-karte__name">{anzeige.beschriftung}</span>
        </span>
      ) : (
        bild
      );
    }
    case "strichcode":
      return <Strichcode module={anzeige.module} klein={klein} />;
    case "bitstrom":
      return <BitStrom bits={anzeige.bits} bitProPixel={anzeige.bitProPixel} />;
    case "code":
      // in Karten und Antworten (klein) ohne Zeilennummern, wenn es nur eine Zeile ist
      return <ProgrammText text={anzeige.text} sprache={anzeige.sprache} markiert={anzeige.markiert} zeilennummern={anzeige.zeilennummern ?? !(klein && !anzeige.text.includes("\n"))} ersteZeile={anzeige.ersteZeile} />;
    case "struktogramm":
      return <Struktogramm baum={anzeige.baum} unterschrift={anzeige.unterschrift} />;
    case "tabelle":
      return <TabelleAnzeige kopf={anzeige.kopf} zeilen={anzeige.zeilen} hervor={anzeige.hervor} unterschrift={anzeige.unterschrift} />;
    case "graph":
      return <GraphAnzeige knoten={anzeige.knoten} kanten={anzeige.kanten} unterschrift={anzeige.unterschrift} />;
    case "diagramm":
      return <DiagrammAnzeige {...anzeige} />;
    case "freimaurer":
      return <FreimaurerZeichen zeichen={anzeige.zeichen} klein={klein} unterschrift={anzeige.unterschrift} />;
    case "freimaurer-tafel":
      return <FreimaurerTafel />;
    case "programm":
      return (
        <Suspense fallback={<span className="kd-klein" role="status">Programm lädt …</span>}>
          <ProgrammWelt anzeige={anzeige} />
        </Suspense>
      );
  }
}

/** Die Maße eines Bildes als Rahmen im Seitenverhältnis, mit der Breite oben und der Höhe an der Seite */
function BildMasse({ breite, hoehe }: { breite: number; hoehe: number }) {
  // maßstäblich: Breite zu Höhe wie die Pixel; bei extremen Verhältnissen eine Mindestdicke, die Richtung bleibt
  const verhaeltnis = breite / hoehe;
  const stil =
    verhaeltnis >= 1
      ? { width: "min(calc(260px * var(--bm-s, 1)), 60vw)", aspectRatio: String(verhaeltnis), minHeight: "14px" }
      : { height: "calc(200px * var(--bm-s, 1))", width: `max(14px, calc(${(200 * verhaeltnis).toFixed(1)}px * var(--bm-s, 1)))` };
  return (
    <span className="kd-bildmasse" role="img" aria-label={`Bild: ${breite} Pixel breit, ${hoehe} Pixel hoch`}>
      <span className="kd-bildmasse__oben kd-num" aria-hidden="true">{breite} Pixel</span>
      <span className="kd-bildmasse__mitte" aria-hidden="true">
        <span className="kd-bildmasse__rahmen" style={stil} />
        <span className="kd-bildmasse__seite kd-num">{hoehe} Pixel</span>
      </span>
    </span>
  );
}
