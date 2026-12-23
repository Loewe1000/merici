import { memo, useContext, useEffect, useRef, type RefObject } from "react";
import { fmt, type KiSetup, type KiState, type KiTheme } from "../../../course/universes/ki";
import { className, measured } from "./kiDaten";
import { Ding, Zeichen } from "./KiZeichen";
import type { Fokus } from "./KiBlatt";
import { MessContext } from "./kiMess";

const NIEMAND: number[] = [];

/** Rollt den Kasten (nie die Seite), bis Zeile i zu sehen ist, oder mit `oben` an den Anfang. Immer auf ganze Zeilen. */
function rolleZu(frame: HTMLElement | null, i: number, oben = false) {
  const row = frame?.querySelector<HTMLElement>(`tr[data-i="${i}"]`);
  if (!frame || !row) return;
  const head = frame.querySelector("thead")?.clientHeight ?? 0;
  const top = row.offsetTop - head,
    bottom = row.offsetTop + row.offsetHeight - frame.clientHeight;
  if (oben) frame.scrollTop = top;
  else if (frame.scrollTop > top) frame.scrollTop = i === 0 ? 0 : top;
  else if (frame.scrollTop < bottom) {
    const first = [...frame.querySelectorAll<HTMLElement>("tbody tr")].find((r) => r.offsetTop - head >= bottom - 1);
    frame.scrollTop = first ? first.offsetTop - head : bottom;
  }
}

/** Zeiger j an der Trainingszeile, deren Abstand gerade gemessen wird. */
function MessZeiger({ i, box }: { i: number; box: RefObject<HTMLDivElement | null> }) {
  const an = useContext(MessContext)?.j === i;
  useEffect(() => {
    if (an) rolleZu(box.current, i);
  }, [an, i, box]);
  return an ? <span className="ki-zeiger is-mess">j</span> : null;
}

/** Datentabelle auf Papier. Die Zeile, um die es geht, trägt einen Zeiger aus Messing; auf dem Blatt liegt dort die Lupe. */
export const Tabelle = memo(function Tabelle({
  setup,
  theme,
  ui,
  test,
  fokus,
  onFokus,
  anfang,
  nachbarn = NIEMAND,
}: {
  setup: KiSetup;
  theme: KiTheme;
  ui: KiState;
  test?: boolean;
  fokus: Fokus | null;
  onFokus: (fokus: Fokus | null) => void;
  /** Vor dem Start und nach dem Lösen steht die Tabelle wieder am Anfang. */
  anfang: boolean;
  /** Nummern der Zeilen, die das gewählte Testobjekt als nächste Nachbarn befragt. */
  nachbarn?: number[];
}) {
  const box = useRef<HTMLDivElement>(null);
  const active = fokus && fokus.test === !!test ? fokus.i : -1;
  // Die aktuelle Zeile bleibt in langen Tabellen im Blick .
  useEffect(() => {
    // Ohne eigene aktuelle Zeile zeigt die Trainingstabelle den ersten befragten Nachbarn.
    if (active >= 0) rolleZu(box.current, active);
    else if (nachbarn.length) rolleZu(box.current, Math.min(...nachbarn), true);
  }, [active, nachbarn]);
  useEffect(() => {
    if (anfang && box.current) box.current.scrollTop = 0;
  }, [anfang]);
  const rows = test ? (setup.test ?? []) : setup.rows;
  if (!rows.length) return null;
  const marked = new Set(test ? [] : ui.marked);
  const showClass = test || !!setup.classes;
  return (
    <section className={`ki-zettel ${test ? "is-test" : ""}`}>
      <h4>{test ? "Testdaten (Testobjekte)" : setup.test?.length ? "Trainingsdaten" : "Datensätze"}</h4>
      <div className="ki-rolle" ref={box}>
        <table className="ki-tabelle">
          <thead>
            <tr>
              <th scope="col">Nr.</th>
              {theme.features.map((name, k) => (
                <th key={name} scope="col" className="is-zahl">
                  {name}
                  {theme.units[k] && <small>{theme.units[k]}</small>}
                </th>
              ))}
              {showClass && <th scope="col">{test ? (measured(setup) ? "Vorhersage" : "Zuordnung") : "Klasse"}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const cls = test ? ui.assigned[i] : (setup.classes?.[i] ?? null);
              const empty = cls === null || cls === undefined;
              return (
                <tr
                  key={i}
                  data-i={i}
                  className={`${marked.has(i) ? "is-markiert" : ""} ${active === i ? "is-aktiv" : ""} ${nachbarn.includes(i) ? "is-befragt" : ""}`}
                  // Rollt die Tabelle unter der ruhenden Maus, wählt das nichts aus.
                  onPointerEnter={(e) => (e.pointerType !== "mouse" || e.nativeEvent.movementX || e.nativeEvent.movementY) && onFokus({ test: !!test, i })}
                  onPointerLeave={(e) => e.pointerType === "mouse" && onFokus(null)}
                >
                  <td className="is-nr">
                    {active === i && <span className="ki-zeiger">{fokus?.name}</span>}
                    {!test && setup.test && <MessZeiger i={i} box={box} />}
                    {i}
                  </td>
                  {row.map((value, k) => (
                    <td key={k} className="is-zahl">
                      {fmt(value)}
                    </td>
                  ))}
                  {showClass && (
                    <td key={String(cls)} className={empty ? "is-offen" : `is-klasse c${cls} ${test ? "is-neu" : ""}`}>
                      {empty ? (
                        "?"
                      ) : (
                        <>
                          <Zeichen theme={setup.theme} k={cls} /> {cls} {className(theme, cls)}
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
});

/** Der Entscheidungsbaum aus dem Auftrag: Zugeordnete Testobjekte landen in der Schale ihres Blattes. */
export function Baum({ setup, theme, ui, fokus }: { setup: KiSetup; theme: KiTheme; ui: KiState; fokus: Fokus | null }) {
  const leaf = fokus?.test ? ui.assigned[fokus.i] : null;
  const edge = (on: boolean, d: string, key: string) => <path key={key} className={`ki-ast ${on ? "is-an" : ""}`} d={d} />;
  const second = leaf === 1 || leaf === 2;
  return (
    <svg
      className="ki-baum"
      viewBox="0 0 330 134"
      role="img"
      aria-label="Entscheidungsbaum: flosse größer als 200? Nein: Rotband. Ja: schnabel größer als 45? Nein: Blaustirn, ja: Gelbfuß."
    >
      {edge(leaf === 0, "M56 36V66", "a")}
      {edge(second, "M130 20H182", "b")}
      {edge(leaf === 1, "M214 36C206 50 165 44 165 66", "c")}
      {edge(leaf === 2, "M274 36V66", "d")}
      {[
        [68, "flosse > 200?"],
        [250, "schnabel > 45?"],
      ].map(([x, text]) => (
        <g key={text} transform={`translate(${x} 20)`} className="ki-frageschild">
          <rect x="-67" y="-18" width="134" height="36" rx="9" />
          <text y="5.5" textAnchor="middle">
            {text}
          </text>
        </g>
      ))}
      {[
        [30, 57, "nein"],
        [158, 14, "ja"],
        [146, 57, "nein"],
        [292, 57, "ja"],
      ].map(([x, y, text]) => (
        <text key={`${x}`} className="ki-ja" x={x} y={y} textAnchor="middle">
          {text}
        </text>
      ))}
      {[55, 165, 275].map((x, k) => {
        const n = ui.assigned.filter((c) => c === k).length;
        return (
          <g key={k} transform={`translate(${x} 80)`} className={`ki-schale c${k} ${leaf === k ? "is-an" : ""}`}>
            <rect x="-52" y="0" width="104" height="52" rx="10" />
            <circle r="15" />
            <g transform="scale(.95)">
              <Ding theme={setup.theme} k={k} />
            </g>
            <text y="29" textAnchor="middle">
              {k} {theme.classNames[k]}
            </text>
            <text y="45" textAnchor="middle" className="ki-schale-zahl">
              {n} zugeordnet
            </text>
          </g>
        );
      })}
    </svg>
  );
}
