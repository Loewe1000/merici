import { useRef, useState, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, GripVertical } from "lucide-react";
import type { Karte } from "../../../content/kodier/aufgaben";
import { anzeigeText } from "../../../content/kodier/zusammenfassung";
import AnzeigeBild from "./Anzeige";
import "./kodier.css";
import "./bausteine.css";

/**
 * Karten in die richtige Reihenfolge bringen. Drei Wege, die auch auf dem iPad gehen: eine Karte antippen und dann die
 * Karte antippen, an deren Stelle sie soll; mit den Pfeiltasten Schritt für Schritt; am Griff ziehen (Zeiger-Ereignisse,
 * die Liste ordnet sich erst beim Loslassen). Ein Ansagebereich meldet jede Änderung für Screenreader.
 */
export default function Reihenfolge({
  karten,
  ordnung,
  onChange,
  gesperrt,
  richtigBis,
  markeAnfang,
  markeEnde,
}: {
  karten: readonly Karte[];
  /** Die ids der Karten, von oben nach unten */
  ordnung: readonly string[];
  onChange: (ordnung: string[]) => void;
  gesperrt?: boolean;
  /** Nach dem Prüfen: so viele Karten von oben stehen richtig, die nächste ist die erste falsche (keine Angabe = nicht markieren) */
  richtigBis?: number;
  markeAnfang?: string;
  markeEnde?: string;
}) {
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const [zieht, setZieht] = useState<{ id: string; start: number; dy: number; ziel: number } | null>(null);
  const [ansage, setAnsage] = useState("");
  const zeilen = useRef(new Map<string, HTMLLIElement>());

  const text = (id: string): string => {
    const k = karten.find((x) => x.id === id);
    return k ? anzeigeText(k.anzeige) : "Karte";
  };
  const setze = (id: string, nach: number, meldung: boolean) => {
    const von = ordnung.indexOf(id);
    if (von < 0 || nach < 0 || nach >= ordnung.length || von === nach) return;
    const neu = [...ordnung];
    neu.splice(von, 1);
    neu.splice(nach, 0, id);
    onChange(neu);
    if (meldung) setAnsage(`${text(id)} steht jetzt an Stelle ${nach + 1} von ${ordnung.length}.`);
  };

  const tippe = (id: string) => {
    if (gesperrt) return;
    if (!gewaehlt) {
      setGewaehlt(id);
      setAnsage(`${text(id)} gewählt. Tippe die Karte an, an deren Stelle sie soll.`);
    } else if (gewaehlt === id) {
      setGewaehlt(null);
      setAnsage("Auswahl aufgehoben.");
    } else {
      setze(gewaehlt, ordnung.indexOf(id), true);
      setGewaehlt(null);
    }
  };

  // Ziehen am Griff: Die Karte folgt dem Zeiger, die Liste ordnet sich erst beim Loslassen (so bleibt der Zeiger an seinem Knopf)
  const zielIndex = (y: number): number => {
    let ziel = ordnung.length - 1;
    for (let i = 0; i < ordnung.length; i++) {
      const el = zeilen.current.get(ordnung[i]);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        ziel = i;
        break;
      }
    }
    return ziel;
  };
  const ziehStart = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (gesperrt) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setGewaehlt(null);
    setZieht({ id, start: e.clientY, dy: 0, ziel: ordnung.indexOf(id) });
  };
  const ziehBewegt = (e: PointerEvent<HTMLButtonElement>) => {
    if (!zieht) return;
    setZieht({ ...zieht, dy: e.clientY - zieht.start, ziel: zielIndex(e.clientY) });
  };
  const ziehEnde = (e: PointerEvent<HTMLButtonElement>, abbruch: boolean) => {
    if (!zieht) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (!abbruch) setze(zieht.id, zieht.ziel, true);
    setZieht(null);
  };

  return (
    <div className="kd-comp kd-reihe-feld">
      <p className="kd-klein" id="kd-reihe-hilfe">
        Tippe eine Karte an und dann die Karte, an deren Stelle sie soll. Oder nutze die Pfeile, oder ziehe die Karte am Griff.
      </p>
      <p className="kd-visually-hidden" role="status" aria-live="polite">
        {ansage}
      </p>
      {markeAnfang && <p className="kd-reihe__marke">{markeAnfang}</p>}
      <ol className="kd-reihe" aria-label="Karten, oben steht die erste" aria-describedby="kd-reihe-hilfe">
        {ordnung.map((id, i) => {
          const karte = karten.find((k) => k.id === id);
          if (!karte) return null;
          const stand = richtigBis === undefined ? undefined : i < richtigBis ? "richtig" : i === richtigBis ? "falsch" : undefined;
          const gezogen = zieht?.id === id;
          return (
            <li
              key={id}
              ref={(el) => {
                if (el) zeilen.current.set(id, el);
                else zeilen.current.delete(id);
              }}
              className="kd-reihe__karte"
              data-gewaehlt={gewaehlt === id ? "ja" : undefined}
              data-zieht={gezogen ? "ja" : undefined}
              data-ziel={zieht && !gezogen && zieht.ziel === i ? "ja" : undefined}
              data-stand={stand}
              style={gezogen ? { transform: `translateY(${zieht.dy}px)` } : undefined}
            >
              <span className="kd-reihe__nr" aria-hidden="true">
                {i + 1}
              </span>
              <button
                type="button"
                className="kd-reihe__inhalt"
                aria-pressed={gewaehlt === id}
                aria-label={`Stelle ${i + 1}: ${text(id)}${gewaehlt === id ? ", gewählt" : ""}${stand === "richtig" ? ", steht richtig" : stand === "falsch" ? ", steht noch nicht richtig" : ""}`}
                disabled={gesperrt}
                onClick={() => tippe(id)}
              >
                <AnzeigeBild anzeige={karte.anzeige} klein />
              </button>
              {!gesperrt && (
                <span className="kd-reihe__knoepfe">
                  <button type="button" className="kd-reihe__knopf" aria-label={`Nach oben: ${text(id)}`} disabled={i === 0} onClick={() => setze(id, i - 1, true)}>
                    <ArrowUp size={20} aria-hidden="true" />
                  </button>
                  <button type="button" className="kd-reihe__knopf" aria-label={`Nach unten: ${text(id)}`} disabled={i === ordnung.length - 1} onClick={() => setze(id, i + 1, true)}>
                    <ArrowDown size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="kd-reihe__knopf kd-reihe__griff"
                    aria-label={`Ziehen: ${text(id)}`}
                    onPointerDown={(e) => ziehStart(e, id)}
                    onPointerMove={ziehBewegt}
                    onPointerUp={(e) => ziehEnde(e, false)}
                    onPointerCancel={(e) => ziehEnde(e, true)}
                  >
                    <GripVertical size={20} aria-hidden="true" />
                  </button>
                </span>
              )}
              {stand === "falsch" && (
                <span className="kd-reihe__zeichen" aria-hidden="true">
                  ✗
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {markeEnde && <p className="kd-reihe__marke">{markeEnde}</p>}
    </div>
  );
}
