import { useRef, type KeyboardEvent } from "react";
import { ARM_NAMEN, BUCHSTABEN, WINKER, type Armstellung } from "../../../content/kodier/codes";
export { ARM_NAMEN };
import "./kodier.css";

/**
 * Das Winkeralphabet mit einer kleinen Nutrotto-Figur (flaches SVG) und einer Fahne in jeder Pfote. Die acht
 * Armstellungen sind dieselben wie auf der Tafel der Klasse (0 = gerade nach unten, 4 = gerade nach oben, im Bild
 * links/rechts gesehen). Die Figur ist reines SVG: Die Tafel mit 26 Zeichen braucht weder Bilder noch WebGL.
 */

const BREITE = 450;
const HOEHE = 300;
const SCHULTER_Y = 178;
const SCHULTER_DX = 62;
const ARM_LAENGE = 60;
const STAB_LAENGE = 46;

/** Ein Arm samt Fahnenstab: wird entlang „nach unten“ gezeichnet und dann gedreht. */
function Arm({ stellung, seite }: { stellung: Armstellung; seite: "links" | "rechts" }) {
  const links = seite === "links";
  const x = 225 + (links ? -SCHULTER_DX : SCHULTER_DX);
  const winkel = (links ? 1 : -1) * stellung * 45;
  // Die Fahne weht nach außen. Bei gerade oder schräg nach oben (außen) kippt sie nach außen unten, sonst läge sie über dem Kopf.
  const nachObenAussen = stellung === 3 || stellung === 4;
  const fahne = (links ? -1 : 1) * (nachObenAussen ? -1 : 1);
  const ende = ARM_LAENGE + STAB_LAENGE;
  return (
    <g transform={`translate(${x} ${SCHULTER_Y}) rotate(${winkel})`}>
      <line x1={0} y1={0} x2={0} y2={ARM_LAENGE} className="kd-winker__arm" />
      <line x1={0} y1={ARM_LAENGE - 4} x2={0} y2={ende} className="kd-winker__stab" />
      <g transform={`scale(${fahne} 1)`}>
        <path d={`M0 ${ende - 38} h34 v38 h-34 z`} className="kd-winker__fahne-gelb" />
        <path d={`M0 ${ende - 38} h34 L0 ${ende} z`} className="kd-winker__fahne-rot" />
      </g>
      <circle cx={0} cy={ARM_LAENGE} r={7} className="kd-winker__pfote" />
    </g>
  );
}

export interface WinkerFigurProps {
  links: Armstellung;
  rechts: Armstellung;
  /** Breite in Pixeln; die Höhe folgt dem Bildformat */
  breite?: number;
  /** Der Buchstabe unter der Figur (nur zur Beschriftung; kein Hinweis auf die Lösung, wenn leer) */
  beschriftung?: string;
  /** Rahmen um die Figur, z. B. bei Zuordnungen */
  schlicht?: boolean;
}

/** Eine einzelne Winkerfigur mit Fahnen in beiden Pfoten. */
export default function WinkerFigur({ links, rechts, breite = 150, beschriftung, schlicht }: WinkerFigurProps) {
  const text = `${beschriftung ? `${beschriftung}: ` : ""}Arm links im Bild ${ARM_NAMEN[links]}, Arm rechts im Bild ${ARM_NAMEN[rechts]}`;
  return (
    <svg
      className={`kd-comp kd-winker${schlicht ? " kd-winker--schlicht" : ""}`}
      viewBox={`0 0 ${BREITE} ${HOEHE}`}
      width={breite}
      height={(breite * HOEHE) / BREITE}
      role="img"
      aria-label={text}
    >
      <ellipse cx={225} cy={286} rx={64} ry={9} className="kd-winker__schatten" />
      <ellipse cx={225} cy={206} rx={56} ry={74} className="kd-winker__koerper" />
      <circle cx={225} cy={96} r={44} className="kd-winker__koerper" />
      <path d="M190 62 L182 34 L206 54 Z M260 62 L268 34 L244 54 Z" className="kd-winker__koerper" />
      <circle cx={209} cy={92} r={6} className="kd-winker__auge" />
      <circle cx={241} cy={92} r={6} className="kd-winker__auge" />
      <path d="M212 112 q13 12 26 0" className="kd-winker__mund" />
      <ellipse cx={225} cy={222} rx={32} ry={40} className="kd-winker__bauch" />
      <Arm stellung={links} seite="links" />
      <Arm stellung={rechts} seite="rechts" />
    </svg>
  );
}

/**
 * Ein Arm-Steller: Die acht Knöpfe stehen in einem 3×3-Feld rund um die Schulter (die Mitte), genau in der Richtung, in die
 * der Arm dann zeigt (im Bild gesehen). So ist der Steller klein genug, um neben der Figur zu stehen. Mit den Pfeiltasten
 * wandert die Auswahl im Kreis.
 */
export function WinkerSteller({
  seite,
  wert,
  onChange,
}: {
  seite: "links" | "rechts";
  wert: Armstellung;
  onChange: (wert: Armstellung) => void;
}) {
  const knoepfe = useRef<(HTMLButtonElement | null)[]>([]);
  const pfeile = seite === "links" ? ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"] : ["↓", "↘", "→", "↗", "↑", "↖", "←", "↙"];
  const taste = (e: KeyboardEvent<HTMLButtonElement>, k: number) => {
    const neu =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (k + 1) % 8 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (k + 7) % 8 : undefined;
    if (neu === undefined) return;
    e.preventDefault();
    onChange(neu as Armstellung);
    knoepfe.current[neu]?.focus();
  };
  return (
    <div className="kd-winker-steller" data-seite={seite} role="radiogroup" aria-label={`Arm ${seite} im Bild einstellen`}>
      <span className="kd-winker-steller__titel">Arm {seite} im Bild</span>
      <span className="kd-winker-steller__unter">{seite === "links" ? "sein rechter Arm" : "sein linker Arm"}</span>
      <div className="kd-winker-steller__uhr">
        <span className="kd-winker-steller__schulter" aria-hidden="true" />
        {([0, 1, 2, 3, 4, 5, 6, 7] as Armstellung[]).map((k) => {
          const winkel = (k * Math.PI) / 4;
          const spalte = 2 + Math.round((seite === "links" ? -1 : 1) * Math.sin(winkel));
          const zeile = 2 + Math.round(Math.cos(winkel));
          return (
            <button
              key={k}
              ref={(el) => {
                knoepfe.current[k] = el;
              }}
              type="button"
              role="radio"
              className="kd-winker-steller__knopf"
              data-aktiv={wert === k ? "ja" : undefined}
              aria-checked={wert === k}
              tabIndex={wert === k ? 0 : -1}
              aria-label={ARM_NAMEN[k]}
              title={ARM_NAMEN[k]}
              style={{ gridColumn: spalte, gridRow: zeile }}
              onClick={() => onChange(k)}
              onKeyDown={(e) => taste(e, k)}
            >
              {pfeile[k]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Figur und Steller zusammen: Auf breitem Platz steht der linke Steller links und der rechte rechts neben der Figur,
 * auf dem Handy liegen beide direkt unter der Figur nebeneinander (links unter dem linken, rechts unter dem rechten Arm).
 * Ohne `onLinks`/`onRechts` (Rückschau) bleibt nur die Figur.
 */
export function WinkerFeld({
  paar,
  zeichen,
  onLinks,
  onRechts,
}: {
  paar: readonly [Armstellung, Armstellung];
  zeichen?: string;
  onLinks?: (wert: Armstellung) => void;
  onRechts?: (wert: Armstellung) => void;
}) {
  return (
    <div className="kd-winker-feld">
      {zeichen && (
        <div className="kd-winker-feld__ziel">
          <CodeZeichen text={zeichen} />
        </div>
      )}
      <div className="kd-winker-feld__figur">
        <WinkerFigur links={paar[0]} rechts={paar[1]} breite={240} beschriftung="Deine Arme" />
      </div>
      {onLinks && <WinkerSteller seite="links" wert={paar[0]} onChange={onLinks} />}
      {onRechts && <WinkerSteller seite="rechts" wert={paar[1]} onChange={onRechts} />}
    </div>
  );
}

/** Das gesuchte Zeichen, schmal und in einer Zeile (wie die Code-Anzeige der anderen Geräte). */
function CodeZeichen({ text }: { text: string }) {
  return (
    <div className="kd-codeanzeige kd-codeanzeige--zeile kd-codeanzeige--schrift" role="img" aria-label={`Zeichen: ${text}`}>
      <span className="kd-codeanzeige__label">Zeichen</span>
      <strong className="kd-codeanzeige__wert kd-num">{text}</strong>
    </div>
  );
}

/** Die ganze Tafel A bis Z mit der Nutrotto-Figur. `klein` macht sie dichter, lässt aber kein Zeichen weg. */
export function WinkerTafel({ markiert, klein = false }: { markiert?: readonly string[]; klein?: boolean }) {
  const breite = klein ? 84 : 110;
  return (
    <div className={`kd-comp kd-tafel kd-tafel--winker${klein ? " kd-tafel--winker-klein" : ""}`} role="list" aria-label="Winkeralphabet, Buchstaben A bis Z">
      {BUCHSTABEN.map((z) => {
        const [links, rechts] = WINKER[z];
        return (
          <figure
            key={z}
            role="listitem"
            className="kd-tafel__zelle"
            data-markiert={markiert?.includes(z) ? "ja" : undefined}
          >
            <WinkerFigur links={links} rechts={rechts} breite={breite} schlicht />
            <figcaption className="kd-tafel__name">{z}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
