import type { ReactNode } from "react";
import type { StruktoKnoten } from "../../../content/kodier/aufgaben";
import { struktoText } from "../../../content/kodier/anzeigen";
import "./kodier.css";
import "./bausteine.css";

/** Ein Knoten des Baums als verschachtelte Kästen (HTML und CSS: der Text bricht um, Größe folgt der Schrift) */
function Knoten({ k }: { k: StruktoKnoten }): ReactNode {
  switch (k.typ) {
    case "anweisung":
      return <div className={k.aufruf ? "kd-nsd__anw kd-nsd__aufruf" : "kd-nsd__anw"}>{k.text}</div>;
    case "sequenz":
      return (
        <div className="kd-nsd__folge">
          {k.schritte.map((s, i) => (
            <Knoten key={i} k={s} />
          ))}
        </div>
      );
    case "verzweigung":
      return (
        <div className="kd-nsd__wenn">
          <div className="kd-nsd__wennkopf">
            <svg className="kd-nsd__dreieck" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline points="0,0 50,100 100,0" />
            </svg>
            <span className="kd-nsd__bedingung">{k.bedingung}</span>
            <span className="kd-nsd__ja">ja</span>
            <span className="kd-nsd__nein">nein</span>
          </div>
          <div className="kd-nsd__zweige">
            <div className="kd-nsd__zweig">
              <Knoten k={k.ja} />
            </div>
            <div className="kd-nsd__zweig">{k.nein ? <Knoten k={k.nein} /> : <div className="kd-nsd__leer" />}</div>
          </div>
        </div>
      );
    case "zaehlschleife":
      return <Schleife kopf={k.kopf} rumpf={k.rumpf} />;
    case "schleife":
      return k.pruefung === "hinten" ? <Schleife kopf={`bis ${k.bedingung}`} rumpf={k.rumpf} hinten /> : <Schleife kopf={`solange ${k.bedingung}`} rumpf={k.rumpf} />;
  }
}

function Schleife({ kopf, rumpf, hinten }: { kopf: string; rumpf: StruktoKnoten; hinten?: boolean }) {
  return (
    <div className="kd-nsd__schleife" data-pruefung={hinten ? "hinten" : "vorn"}>
      <div className="kd-nsd__schleifenkopf">{kopf}</div>
      <div className="kd-nsd__balken" aria-hidden="true" />
      <div className="kd-nsd__rumpf">
        <Knoten k={rumpf} />
      </div>
    </div>
  );
}

/**
 * Struktogramm nach Nassi und Shneiderman aus einem Baum: Anweisung, Folge, Verzweigung mit „ja“ und „nein“,
 * Zählschleife, Schleife mit Bedingung (Prüfung vorn oder hinten). Für Screenreader steht der Ablauf als Text im Label.
 */
export default function Struktogramm({ baum, unterschrift }: { baum: StruktoKnoten; unterschrift?: string }) {
  return (
    <figure className="kd-comp kd-nsd-rahmen">
      <div className="kd-nsd" role="img" aria-label={`Struktogramm: ${struktoText(baum)}`}>
        <Knoten k={baum} />
      </div>
      {unterschrift && <figcaption>{unterschrift}</figcaption>}
    </figure>
  );
}
