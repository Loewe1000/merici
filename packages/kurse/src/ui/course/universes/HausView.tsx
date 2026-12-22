import { useEffect, useId, useMemo, type ReactNode } from "react";
import { createState } from "../../../course/engine";
import {
  mitTemps,
  pruefeTakt,
  regelInfo,
  sollListe,
  type AktorName,
  type HausSetup,
  type HausState,
  type Messwerte,
  type Sensor,
} from "../../../course/universes/haus";
import type { UniverseViewProps } from "./UniverseView";
import "./haus.css";

/**
 * Smarthaus: Querschnitt eines Hauses (SVG) mit Sensoren (Eingabe) und Aktoren (Ausgabe), darüber die schmale Kette
 * Eingabe, Programm, Ausgabe (immer waagerecht, nur die Werte, die das Level braucht), darunter die Zeitleiste der
 * Takte mit Messwerten und einem Häkchen oder Kreuz je Takt. Das Haus füllt die Höhe, die dazwischen bleibt.
 * Geräte ohne Bezug zum Level erscheinen blass.
 * Alles ist 2D; Bewegungen sind reine CSS-Animationen.
 */

const jaNein = (wert: boolean) => (wert ? "ja" : "nein");

const SENSOR_ZEILEN: Record<
  Exclude<Sensor, "stunde">,
  { name: string; text: (m: Messwerte) => string }
> = {
  temp: { name: "Temperatur", text: (m) => `${m.temp} °C` },
  hell: { name: "Helligkeit", text: (m) => String(m.hell) },
  bewegung: { name: "Bewegung", text: (m) => jaNein(m.bewegung) },
  tuer: { name: "Tür", text: (m) => (m.tuer ? "offen" : "zu") },
  regen: { name: "Regen", text: (m) => jaNein(m.regen) },
};

const zahlText = (wert: number | string | null) =>
  wert === null ? "leer" : typeof wert === "number" ? String(Math.round(wert * 100) / 100).replace(".", ",") : wert;

export default function HausView({ task, state, onReady }: UniverseViewProps) {
  const setup = task.universeSetup as HausSetup;
  const initial = useMemo(() => createState(task).universe as HausState, [task]);
  const welt = (state.universe ?? initial) as HausState;
  useEffect(() => {
    onReady?.(true);
    return () => onReady?.(false);
  }, [onReady, task]);

  const n = setup.takte.length;
  const jetzt = Math.min(welt.takt, n - 1);
  const echt = mitTemps(setup, welt.temps);
  const m = echt.takte[jetzt];
  const info = regelInfo(setup);
  const fertig = state.status === "success" || state.status === "error";
  const aktoren = welt.aktoren;

  // Ergebnis je Takt: abgeschlossene durch warte(); der letzte laufende Takt zählt, wenn das Programm beendet ist.
  const ergebnis: ("ok" | "falsch" | "offen")[] = setup.takte.map((_, t) => {
    if (t < welt.ergebnis.length) return welt.ergebnis[t].ok ? "ok" : "falsch";
    if (fertig && t === welt.takt && t === n - 1)
      return pruefeTakt(echt, t, aktoren).length ? "falsch" : "ok";
    return "offen";
  });

  // Nur das, was das Level braucht: Sensoren aus der Regel, Aktoren, die sich im Tag ändern (oder gerade falsch stehen).
  const sensorRel = new Set<Sensor>(info.zeigt);
  const soll = sollListe(setup);
  const aktorRel = new Set<AktorName>(info.variiert);
  for (const name of Object.keys(aktoren) as AktorName[]) {
    if (soll.some((x) => x[name] !== initial.aktoren[name]) || aktoren[name] !== initial.aktoren[name])
      aktorRel.add(name);
  }
  const sensoren: { name: string; wert: string }[] = [
    ...(sensorRel.has("stunde") ? [{ name: "Uhrzeit", wert: `${m.stunde} Uhr` }] : []),
    ...(Object.keys(SENSOR_ZEILEN) as (keyof typeof SENSOR_ZEILEN)[])
      .filter((schluessel) => sensorRel.has(schluessel))
      .map((schluessel) => ({
        name: SENSOR_ZEILEN[schluessel].name,
        wert: SENSOR_ZEILEN[schluessel].text(m),
      })),
  ];
  const alleAktoren: { schluessel: AktorName; name: string; wert: string; an: boolean }[] = [
    { schluessel: "lampe", name: "Lampe", wert: aktoren.lampe ? "an" : "aus", an: aktoren.lampe },
    { schluessel: "heizung", name: "Heizung", wert: aktoren.heizung ? "an" : "aus", an: aktoren.heizung },
    { schluessel: "fenster", name: "Fenster", wert: aktoren.fenster ? "auf" : "zu", an: aktoren.fenster },
    { schluessel: "alarm", name: "Alarm", wert: aktoren.alarm ? "an" : "aus", an: aktoren.alarm },
    { schluessel: "anzeige", name: "Anzeige", wert: zahlText(aktoren.anzeige), an: aktoren.anzeige !== null },
  ];
  const aktorChips = alleAktoren.filter((a) => aktorRel.has(a.schluessel));
  const sichtbar = info.zeigt.filter((s): s is Exclude<Sensor, "stunde"> => s !== "stunde");

  return (
    <div
      className="haus-view"
      role="group"
      aria-label={`Smarthaus, Takt ${jetzt + 1} von ${n}, ${m.stunde} Uhr`}
    >
      <div className="haus-inner">
        <div className="haus-eva" aria-label="Eingabe, Programm, Ausgabe">
          <section className="haus-box haus-box-in">
            <h4>
              Eingabe <small>Sensoren</small>
            </h4>
            <ul className="haus-chips">
              {sensoren.length ? (
                sensoren.map((s) => (
                  <li key={s.name} className="haus-chip haus-chip-sensor">
                    <span>{s.name}</span>
                    <b>{s.wert}</b>
                  </li>
                ))
              ) : (
                <li className="haus-chip-leer">hier nicht nötig</li>
              )}
            </ul>
          </section>
          <div className="haus-mitte" aria-hidden="true">
            <span>Programm</span>
            <span className="haus-pfeil">➜</span>
          </div>
          <section className="haus-box haus-box-out">
            <h4>
              Ausgabe <small>Aktoren</small>
            </h4>
            <ul className="haus-chips">
              {aktorChips.map((a) => (
                <li key={a.name} className={`haus-chip haus-chip-aktor ${a.an ? "is-an" : ""}`}>
                  <span>{a.name}</span>
                  <b>{a.wert}</b>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <Haus m={m} aktoren={aktoren} sensorRel={sensorRel} aktorRel={aktorRel} />

        {n > 1 && (
          <div className="haus-zeit" aria-label="Zeitleiste der Takte">
            <div
              className="haus-zeit-grid"
              style={{ gridTemplateColumns: `5.2rem repeat(${n}, minmax(2.4rem, 4.6rem))` }}
            >
              <span className="haus-th">Takt</span>
              {ergebnis.map((e, t) => (
                <span
                  key={t}
                  className={`haus-td haus-ergebnis is-${e} ${t === jetzt ? "is-jetzt" : ""}`}
                  title={e === "falsch" ? (welt.ergebnis[t]?.fehler[0] ?? "") : undefined}
                  aria-label={`Takt ${t + 1}: ${e === "ok" ? "richtig" : e === "falsch" ? "falsch" : "noch offen"}`}
                >
                  {t + 1}
                  {e !== "offen" && <b>{e === "ok" ? "✓" : "✗"}</b>}
                </span>
              ))}
              {sensorRel.has("stunde") && (
                <ZeitZeile name="Uhrzeit" werte={setup.takte.map((x) => String(x.stunde))} jetzt={jetzt} />
              )}
              {sichtbar.map((schluessel) => (
                <ZeitZeile
                  key={schluessel}
                  name={SENSOR_ZEILEN[schluessel].name}
                  werte={echt.takte.map((x, t) =>
                    // Wirkt die Heizung zurück, stehen künftige Temperaturen noch nicht fest.
                    setup.wirkung && schluessel === "temp" && t > jetzt ? "?" : SENSOR_ZEILEN[schluessel].text(x),
                  )}
                  jetzt={jetzt}
                  an={
                    schluessel === "bewegung" || schluessel === "tuer" || schluessel === "regen"
                      ? setup.takte.map((x) => x[schluessel])
                      : undefined
                  }
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ZeitZeile({
  name,
  werte,
  jetzt,
  an,
}: {
  name: string;
  werte: string[];
  jetzt: number;
  an?: boolean[];
}) {
  return (
    <>
      <span className="haus-th">{name}</span>
      {werte.map((wert, t) => (
        <span
          key={t}
          className={`haus-td ${t === jetzt ? "is-jetzt" : ""} ${an?.[t] ? "is-ein" : ""}`}
        >
          {wert}
        </span>
      ))}
    </>
  );
}

// ------------------------------------------------------------------ Haus im Querschnitt

function Haus({
  m,
  aktoren,
  sensorRel,
  aktorRel,
}: {
  m: Messwerte;
  aktoren: HausState["aktoren"];
  sensorRel: Set<Sensor>;
  aktorRel: Set<AktorName>;
}) {
  const id = useId().replace(/:/g, "");
  const sonne = m.stunde >= 6 && m.stunde < 20;
  // Dunkle Tagstunde: Wolken vor der Sonne, nur wo die Helligkeit zählt.
  const bedeckt = sonne && sensorRel.has("hell") && m.hell < 50;
  // Zeiger der Uhr: Stundenzeiger, 30 Grad je Stunde.
  const winkel = ((m.stunde % 12) * 30 * Math.PI) / 180;
  const hoehe = Math.max(4, Math.min(36, ((m.temp + 10) / 45) * 36));
  const anzeige = aktoren.anzeige === null ? "" : zahlText(aktoren.anzeige);
  return (
    <svg
      className="haus-svg"
      viewBox="6 0 750 328"
      role="img"
      aria-label={`Querschnitt des Hauses. Lampe ${aktoren.lampe ? "an" : "aus"}, Heizung ${aktoren.heizung ? "an" : "aus"}, Fenster ${aktoren.fenster ? "auf" : "zu"}, Alarm ${aktoren.alarm ? "an" : "aus"}, Anzeige ${aktoren.anzeige === null ? "leer" : zahlText(aktoren.anzeige)}.`}
    >
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#ffd84a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffd84a" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Himmel und Boden */}
      <rect x="-800" y="-600" width="2400" height="1600" className="h-himmel" />
      <rect x="-800" y="322" width="2400" height="700" className="h-boden" />

      {/* Sonne oder Mond nach der Uhrzeit */}
      {sonne ? (
        <g className="h-sonne">
          <circle cx="55" cy="62" r="22" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((grad) => (
            <line
              key={grad}
              x1={55 + Math.cos((grad * Math.PI) / 180) * 30}
              y1={62 + Math.sin((grad * Math.PI) / 180) * 30}
              x2={55 + Math.cos((grad * Math.PI) / 180) * 40}
              y2={62 + Math.sin((grad * Math.PI) / 180) * 40}
            />
          ))}
        </g>
      ) : (
        <g className="h-mond">
          <circle cx="55" cy="62" r="22" />
          <circle cx="65" cy="56" r="19" className="h-himmel" />
          <circle cx="100" cy="36" r="2" />
          <circle cx="20" cy="110" r="2" />
          <circle cx="92" cy="104" r="2" />
        </g>
      )}

      {bedeckt && (
        <g>
          <ellipse cx="70" cy="74" rx="36" ry="17" className="h-wolke" />
          <ellipse cx="46" cy="80" rx="24" ry="13" className="h-wolke" />
          <ellipse cx="94" cy="80" rx="22" ry="12" className="h-wolke" />
        </g>
      )}

      {/* Regenwolke */}
      {sensorRel.has("regen") && m.regen && (
        <g className="h-regen">
          <ellipse cx="690" cy="62" rx="42" ry="20" className="h-wolke" />
          <ellipse cx="660" cy="70" rx="28" ry="16" className="h-wolke" />
          <ellipse cx="718" cy="72" rx="26" ry="14" className="h-wolke" />
          {[650, 670, 690, 710, 730].map((x, i) => (
            <line key={x} x1={x} y1="92" x2={x - 6} y2="112" className="h-tropfen" style={{ animationDelay: `${i * 0.18}s` }} />
          ))}
        </g>
      )}

      {/* Dach, Wände, Räume */}
      <polygon points="90,112 360,38 630,112" className="h-dach" />
      <rect x="110" y="108" width="500" height="214" className="h-wand" />
      <line x1="360" y1="108" x2="360" y2="322" className="h-trenner" />
      <text x="124" y="130" className="h-raum">Wohnzimmer</text>
      <text x="374" y="130" className="h-raum">Flur</text>

      {/* Fenster (Aktor) an der linken Wand */}
      <Gerat egal={!aktorRel.has("fenster")}>
        {aktoren.fenster ? (
          <g>
            <polygon points="110,190 72,174 72,262 110,278" className="h-glas h-fenster-auf" />
            <line x1="110" y1="190" x2="110" y2="278" className="h-rahmen" />
          </g>
        ) : (
          <g>
            <rect x="103" y="190" width="14" height="88" className="h-glas" />
            <line x1="110" y1="190" x2="110" y2="278" className="h-rahmen" />
          </g>
        )}
        <Etikett x={104} y={158} text="Fenster" art="aktor" anker="end" />
      </Gerat>

      {/* Thermometer (Sensor) */}
      <Gerat egal={!sensorRel.has("temp")}>
        <rect x="177" y="136" width="10" height="42" rx="5" className="h-rohr" />
        <rect x="179" y={178 - hoehe} width="6" height={hoehe} rx="3" className="h-quecksilber" />
        <circle cx="182" cy="182" r="8" className="h-quecksilber" />
        <Etikett x={182} y={202} text="Thermometer" art="sensor" />
      </Gerat>

      {/* Lampe (Aktor) mit Lichtschein */}
      <Gerat egal={!aktorRel.has("lampe")}>
        {aktoren.lampe && <circle cx="310" cy="158" r="80" fill={`url(#${id}-glow)`} className="h-schein" />}
        <line x1="310" y1="108" x2="310" y2="138" className="h-kabel" />
        <circle cx="310" cy="152" r="14" className={aktoren.lampe ? "h-birne is-an" : "h-birne"} />
        <Etikett x={310} y={202} text="Lampe" art="aktor" />
      </Gerat>

      {/* Lichtsensor (Sensor) */}
      <Gerat egal={!sensorRel.has("hell")}>
        <circle cx="182" cy="254" r="10" className="h-sensor-kopf" />
        <line x1="182" y1="244" x2="182" y2="233" className="h-sensor-strahl" />
        <line x1="190" y1="247" x2="198" y2="239" className="h-sensor-strahl" />
        <line x1="174" y1="247" x2="166" y2="239" className="h-sensor-strahl" />
        <Etikett x={182} y={304} text="Lichtsensor" art="sensor" />
      </Gerat>

      {/* Heizung (Aktor) */}
      <Gerat egal={!aktorRel.has("heizung")}>
        {aktoren.heizung && (
          <g className="h-hitze">
            {[286, 310, 334].map((x, i) => (
              <path key={x} d={`M${x} 240 q-4 -5 0 -10 q4 -5 0 -10`} style={{ animationDelay: `${i * 0.25}s` }} />
            ))}
          </g>
        )}
        <g className={aktoren.heizung ? "h-heizung is-an" : "h-heizung"}>
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={275 + i * 15} y="242" width="11" height="44" rx="4" />
          ))}
        </g>
        <Etikett x={310} y={304} text="Heizung" art="aktor" />
      </Gerat>

      {/* Bewegungsmelder (Sensor) mit Person */}
      <Gerat egal={!sensorRel.has("bewegung")}>
        <rect x="414" y="136" width="22" height="12" rx="3" className="h-sensor-kopf" />
        <path d="M425 156 q10 8 0 16" className={m.bewegung ? "h-welle is-an" : "h-welle"} />
        <path d="M425 152 q16 12 0 24" className={m.bewegung ? "h-welle is-an" : "h-welle"} />
        <Etikett x={425} y={202} text="Bewegung" art="sensor" />
        {sensorRel.has("bewegung") && m.bewegung && (
          <g className="h-person">
            <circle cx="495" cy="247" r="9" />
            <rect x="486" y="257" width="18" height="30" rx="6" />
          </g>
        )}
      </Gerat>

      {/* Uhr (Sensor) */}
      <Gerat egal={!sensorRel.has("stunde")}>
        <circle cx="545" cy="155" r="17" className="h-uhr" />
        <line x1="545" y1="155" x2={545 + Math.sin(winkel) * 10} y2={155 - Math.cos(winkel) * 10} className="h-zeiger" />
        <line x1="545" y1="155" x2="545" y2="141" className="h-zeiger h-zeiger-duenn" />
        <Etikett x={545} y={202} text="Uhr" art="sensor" />
      </Gerat>

      {/* Anzeige (Aktor) */}
      <Gerat egal={!aktorRel.has("anzeige")}>
        <rect x="380" y="228" width="90" height="44" rx="6" className="h-schirm" />
        <text x="425" y="259" className="h-schirm-text" style={{ fontSize: anzeige.length > 7 ? 16 : 24 }}>
          {anzeige}
        </text>
        <Etikett x={425} y={304} text="Anzeige" art="aktor" />
      </Gerat>

      {/* Alarm (Aktor) */}
      <Gerat egal={!aktorRel.has("alarm")}>
        {aktoren.alarm && (
          <g className="h-alarm-ringe">
            <circle cx="545" cy="250" r="20" />
            <circle cx="545" cy="250" r="32" />
          </g>
        )}
        <circle cx="545" cy="250" r="13" className={aktoren.alarm ? "h-sirene is-an" : "h-sirene"} />
        <text x="545" y="256" className="h-sirene-text">!</text>
        <Etikett x={545} y={304} text="Alarm" art="aktor" />
      </Gerat>

      {/* Tür (Türkontakt als Sensor) in der rechten Wand */}
      <Gerat egal={!sensorRel.has("tuer")}>
        {sensorRel.has("tuer") && m.tuer ? (
          <g>
            <rect x="602" y="196" width="16" height="126" className="h-tuer-offen" />
            <polygon points="610,196 660,210 660,322 610,322" className="h-tuer" />
          </g>
        ) : (
          <rect x="602" y="196" width="16" height="126" className="h-tuer" />
        )}
        <Etikett x={624} y={168} text="Türkontakt" art="sensor" anker="start" />
      </Gerat>

      {/* Regensensor (Sensor) auf dem Dach */}
      <Gerat egal={!sensorRel.has("regen")}>
        <rect x="348" y="56" width="24" height="10" rx="3" className="h-sensor-kopf" />
        <Etikett x={360} y={18} text="Regensensor" art="sensor" />
      </Gerat>
    </svg>
  );
}

/** Gerät im Haus: Geräte ohne Bezug zum Level erscheinen blass (und auf schmaler Bühne ohne Beschriftung). */
function Gerat({ egal, children }: { egal: boolean; children: ReactNode }) {
  return <g className={egal ? "h-gerat is-egal" : "h-gerat"}>{children}</g>;
}

/**
 * Beschriftung eines Geräts als Pille: Sensoren (Eingabe) gestrichelt und blau, Aktoren (Ausgabe) gefüllt und warm.
 * Die Pille wächst per CSS mit der Bühne (Beamer) und ist auf schmaler Bühne größer.
 */
function Etikett({
  x,
  y,
  text,
  art,
  anker = "middle",
}: {
  x: number;
  y: number;
  text: string;
  art: "sensor" | "aktor";
  anker?: "start" | "middle" | "end";
}) {
  const breite = Math.round(text.length * 9 + 16);
  const links = anker === "start" ? 0 : anker === "end" ? -breite : -breite / 2;
  return (
    <g className={`h-etikett h-etikett-${art} is-${anker}`} transform={`translate(${x} ${y})`}>
      <g className="h-etikett-in">
        <rect x={links} y={-13} width={breite} height={26} rx={13} className="h-pille" />
        <text x={links + breite / 2} y={5.5} className="h-etikett-text">
          {text}
        </text>
      </g>
    </g>
  );
}
