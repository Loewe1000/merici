import { useEffect, useRef } from "react";
import type { AktorName, Messwerte, Sensor } from "../../../course/universes/haus";

/** Smarthaus: die Kette Eingabe, Programm, Ausgabe über dem Haus und die Tabelle der Takte darunter. */

/** Echtes Minuszeichen */
const zahl = (wert: number) => String(wert).replace("-", "−");
const jaNein = (wert: boolean) => (wert ? "ja" : "nein");
export const zahlText = (wert: number | string | null) =>
  wert === null ? "leer" : typeof wert === "number" ? String(Math.round(wert * 100) / 100).replace(".", ",") : wert;

export const SENSOR_ZEILEN: { schluessel: Sensor; name: string; text: (m: Messwerte) => string; tabelle?: (m: Messwerte) => string; einheit?: string }[] = [
  { schluessel: "stunde", name: "Uhrzeit", text: (m) => `${m.stunde} Uhr`, tabelle: (m) => String(m.stunde) },
  { schluessel: "temp", name: "Temperatur", text: (m) => `${zahl(m.temp)} °C`, tabelle: (m) => zahl(m.temp), einheit: "°C" },
  { schluessel: "hell", name: "Helligkeit", text: (m) => String(m.hell) },
  { schluessel: "bewegung", name: "Bewegung", text: (m) => jaNein(m.bewegung) },
  { schluessel: "tuer", name: "Tür", text: (m) => (m.tuer ? "offen" : "zu") },
  { schluessel: "regen", name: "Regen", text: (m) => jaNein(m.regen) },
];
const JA_NEIN = new Set<Sensor>(["bewegung", "tuer", "regen"]);

export interface AktorWert {
  schluessel: AktorName;
  name: string;
  wert: string;
  an: boolean;
}

export function Kette({ m, sensoren, aktoren }: { m: Messwerte; sensoren: ReadonlySet<Sensor>; aktoren: AktorWert[] }) {
  const zeilen = SENSOR_ZEILEN.filter((s) => sensoren.has(s.schluessel));
  return (
    <div className="haus-kette" role="group" aria-label="Eingabe, Programm, Ausgabe">
      <section className="haus-box is-ein">
        <h4>
          Eingabe <small>Sensoren</small>
        </h4>
        <ul>
          {zeilen.length ? (
            zeilen.map((s) => (
              <li key={s.schluessel}>
                <span>{s.name}</span>
                {/* Neuer Wert: das Feld stupst kurz */}
                <b key={s.text(m)} className="w-stups">{s.text(m)}</b>
              </li>
            ))
          ) : (
            <li className="is-leer">hier nicht nötig</li>
          )}
        </ul>
      </section>
      <div className="haus-programm" aria-hidden="true">
        <span>Programm</span>
        <svg viewBox="0 0 44 14">
          <path d="M2 7h36M32 2l6 5-6 5" />
        </svg>
      </div>
      <section className="haus-box is-aus">
        <h4>
          Ausgabe <small>Aktoren</small>
        </h4>
        <ul>
          {aktoren.map((a) => (
            <li key={a.schluessel} className={a.an ? "is-an" : undefined}>
              <span>{a.name}</span>
              <b key={a.wert} className="w-stups">{a.wert}</b>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export interface TaktZeile {
  stand: "ok" | "falsch" | "offen";
  fehler?: string;
  messwerte: Messwerte;
  /** Künftige Temperaturen stehen noch nicht fest, wenn die Heizung auf sie zurückwirkt. */
  tempOffen: boolean;
}

export function Taktplan({ takte, jetzt, sensoren }: { takte: TaktZeile[]; jetzt: number; sensoren: ReadonlySet<Sensor> }) {
  const rahmen = useRef<HTMLDivElement>(null);
  // Der laufende Takt bleibt im Blick, wenn die Tabelle breiter als die Bühne ist.
  useEffect(() => {
    const r = rahmen.current;
    const spalte = r?.querySelector<HTMLElement>(".is-jetzt");
    if (!r || !spalte || r.scrollWidth <= r.clientWidth) return;
    r.scrollLeft = spalte.offsetLeft - r.clientWidth / 2;
  }, [jetzt]);
  // Passt die Tabelle nicht in die Breite, blendet der rechte Rand aus, solange dort noch Takte liegen.
  useEffect(() => {
    const r = rahmen.current;
    if (!r) return;
    const pruefe = () => {
      const kopf = r.querySelector<HTMLElement>("[scope=row]")!.offsetWidth;
      r.style.scrollPaddingLeft = `${kopf}px`;
      // Auch ganz rechts beginnt die Ansicht mit einer ganzen Spalte.
      const spalten = [...r.querySelectorAll<HTMLElement>("[scope=col]")].map((e) => e.getBoundingClientRect().width);
      // Gemessen am Platz der Bühne (Rand wie in haus.css), nicht am Rahmen selbst: Der wächst mit dem Innenabstand, das würde flackern.
      const zuBreit = kopf + spalten.reduce((a, b) => a + b, 0) + 4 > r.parentElement!.clientWidth - 8;
      (r.firstElementChild as HTMLElement).style.paddingRight = zuBreit ? `${(r.clientWidth - kopf) % spalten[0]}px` : "";
      r.classList.toggle("is-mehr", r.scrollLeft + r.clientWidth < r.scrollWidth - 2);
    };
    const beobachter = new ResizeObserver(pruefe);
    beobachter.observe(r);
    beobachter.observe(r.firstElementChild!);
    r.addEventListener("scroll", pruefe, { passive: true });
    return () => {
      beobachter.disconnect();
      r.removeEventListener("scroll", pruefe);
    };
  }, []);
  return (
    <div className={`haus-plan${sensoren.has("tuer") ? " mit-tuer" : ""}`} ref={rahmen} role="group" aria-label="Zeitleiste der Takte" tabIndex={-1}>
      <table>
        <thead>
          <tr>
            <th scope="row">Takt</th>
            {takte.map((t, i) => (
              <th
                key={i}
                scope="col"
                className={`is-${t.stand}${i === jetzt ? " is-jetzt" : ""}`}
                title={t.fehler}
                aria-label={`Takt ${i + 1}: ${t.stand === "ok" ? "richtig" : t.stand === "falsch" ? "falsch" : "noch offen"}`}
              >
                {i + 1}
                {t.stand !== "offen" && <b className="w-stups">{t.stand === "ok" ? "✓" : "✗"}</b>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SENSOR_ZEILEN.filter((s) => sensoren.has(s.schluessel)).map((s) => (
            <tr key={s.schluessel}>
              <th scope="row">
                {s.einheit ? <><span className="haus-lang">{s.name}</span><span className="haus-kurz">{s.name.slice(0, 4)}. {s.einheit}</span></> : s.name}
              </th>
              {takte.map((t, i) => {
                const m = t.messwerte;
                const ja = JA_NEIN.has(s.schluessel) && m[s.schluessel] === true;
                return (
                  <td key={i} className={`${i === jetzt ? "is-jetzt" : ""}${ja ? " is-ja" : ""}`}>
                    {s.schluessel === "temp" && t.tempOffen ? "?" : <>{(s.tabelle ?? s.text)(m)}{s.einheit && <span className="haus-lang"> {s.einheit}</span>}</>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
