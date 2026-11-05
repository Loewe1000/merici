import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent } from "react";
import { STUFEN_NAMEN, maxWert, pixelBits, rasterZeilen, rasterZuBits, type Raster } from "../../../content/kodier/raster";
import "./kodier.css";
import "./pixelraster.css";

/** Die Farbstufe (0 bis 3) eines Pixels: bei einem Bit ist 1 schwarz, bei zwei Bit zählen die vier Grautöne. */
const stufe = (wert: number, bitProPixel: 1 | 2): number => (bitProPixel === 1 ? (wert ? 3 : 0) : wert);

/** Name eines Pixelwerts für Screenreader: „weiß (0)“, „hellgrau (01)“ */
const wertName = (wert: number, bitProPixel: 1 | 2): string => `${STUFEN_NAMEN[stufe(wert, bitProPixel)]} (${pixelBits(wert, bitProPixel)})`;

export interface PixelrasterProps {
  breite: number;
  hoehe: number;
  bitProPixel: 1 | 2;
  pixel: readonly number[];
  /** Fehlt `onChange`, ist das Raster nur eine Anzeige. */
  onChange?: (pixel: number[]) => void;
  /** Ziffern im Pixel (immer bei zwei Bit sinnvoll, damit die Stufe nie nur an der Farbe hängt) oder die Bitfolge darunter */
  bits?: "keine" | "im-pixel" | "darunter";
  /** Zeilennummern links */
  nummern?: boolean;
  /** Zeilen, die nach dem Prüfen nicht stimmen (ab 0) */
  markiertZeilen?: readonly number[];
  /** Kantenlänge einer Zelle in px; Standard je nach Breite */
  zellen?: number;
  beschriftung?: string;
  /** Das Pixel mit dem Fokus oder unter der Maus (für den Bit-Strom) */
  onFokus?: (index: number | null) => void;
  /** Bei zwei Bit: ohne Pinselleiste (der Aufrufer zeigt sie selbst) */
  ohnePinsel?: boolean;
}

/**
 * Kantenlänge einer Zelle: bedienbar 44 px (Tippfläche; auf schmalen Handys schrumpft sie über `--px-schmal` nur so weit,
 * wie das Bild in die Karte passt), reine Anzeige so groß, dass man Pixel zählen kann (bis 40 px, mindestens 18 px).
 */
export function standardZelle(breite: number, bedienbar: boolean): number {
  if (bedienbar) return 44;
  return Math.max(18, Math.min(40, Math.floor(440 / Math.max(1, breite))));
}

/**
 * Die Pixelwand: ein Bild aus quadratischen Pixeln. Mit `onChange` lässt sich ein Pixel antippen (ein Bit: weiß/schwarz
 * umschalten; zwei Bit: mit dem gewählten Pinsel malen, derselbe Pinsel noch einmal setzt auf weiß zurück). Pfeiltasten
 * bewegen den Fokus, Leertaste und Enter setzen, die Ziffern 0 bis 3 setzen die Stufe. Die Bildfarben sind Inhalt und
 * gelten in hellem und dunklem Schema gleich.
 */
export default function Pixelraster({
  breite,
  hoehe,
  bitProPixel,
  pixel,
  onChange,
  bits = "keine",
  nummern,
  markiertZeilen,
  zellen,
  beschriftung,
  onFokus,
  ohnePinsel,
}: PixelrasterProps) {
  const [pinsel, setPinsel] = useState(maxWert(bitProPixel));
  const [fokus, setFokus] = useState(0);
  const knoepfe = useRef<(HTMLButtonElement | null)[]>([]);
  const bedienbar = !!onChange;
  const z = zellen ?? standardZelle(breite, bedienbar);
  const falsch = new Set(markiertZeilen ?? []);
  const mitSpalte = !!nummern || falsch.size > 0;
  const stil = { "--px-z": `${z}px`, "--px-n": breite, "--px-schmal": `calc((100vw - ${mitSpalte ? 120 : 96}px) / ${breite})` } as CSSProperties;
  const ziffernImPixel = bits === "im-pixel" || (bitProPixel === 2 && bits !== "darunter");

  const setze = (index: number, wert: number) => {
    if (!onChange || pixel[index] === wert) return;
    const neu = [...pixel];
    neu[index] = wert;
    onChange(neu);
  };
  const antippen = (index: number) => {
    if (bitProPixel === 1) setze(index, pixel[index] ? 0 : 1);
    else setze(index, pixel[index] === pinsel ? 0 : pinsel);
  };
  const geheZu = (index: number) => {
    const ziel = Math.max(0, Math.min(breite * hoehe - 1, index));
    setFokus(ziel);
    knoepfe.current[ziel]?.focus();
  };
  const taste = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const zeile = Math.floor(index / breite);
    const spalte = index % breite;
    switch (e.key) {
      case "ArrowRight":
        e.preventDefault();
        return geheZu(spalte < breite - 1 ? index + 1 : index);
      case "ArrowLeft":
        e.preventDefault();
        return geheZu(spalte > 0 ? index - 1 : index);
      case "ArrowDown":
        e.preventDefault();
        return geheZu(zeile < hoehe - 1 ? index + breite : index);
      case "ArrowUp":
        e.preventDefault();
        return geheZu(zeile > 0 ? index - breite : index);
      case "Home":
        e.preventDefault();
        return geheZu(zeile * breite);
      case "End":
        e.preventDefault();
        return geheZu(zeile * breite + breite - 1);
    }
    if (/^[0-3]$/.test(e.key) && Number(e.key) <= maxWert(bitProPixel)) {
      e.preventDefault();
      setze(index, Number(e.key));
    }
  };

  const beschreibung = `${beschriftung ? `${beschriftung}: ` : ""}Bild, ${breite} Pixel breit und ${hoehe} hoch${
    bitProPixel === 2 ? ", vier Graustufen" : ", schwarz und weiß"
  }${bedienbar ? "" : `. ${rasterZeilen({ breite, hoehe, bitProPixel, pixel }).map((r, i) => `Zeile ${i + 1}: ${r}`).join(". ")}`}`;

  const zeilen = Array.from({ length: hoehe }, (_, zeile) => zeile);
  return (
    <div className="kd-comp kd-px" style={stil} data-bedienbar={bedienbar ? "ja" : undefined} data-ziffern={ziffernImPixel ? "ja" : undefined}>
      <div
        className="kd-px__feld"
        role={bedienbar ? "grid" : "img"}
        aria-label={beschreibung}
        aria-rowcount={bedienbar ? hoehe : undefined}
        aria-colcount={bedienbar ? breite : undefined}
      >
        {zeilen.map((zeile) => (
          <div key={zeile} className="kd-px__zeile" role={bedienbar ? "row" : undefined} data-falsch={falsch.has(zeile) ? "ja" : undefined}>
            {mitSpalte && (
              <span className="kd-px__nummer kd-num" aria-hidden="true">
                {falsch.has(zeile) ? "✗" : nummern ? zeile + 1 : ""}
              </span>
            )}
            {Array.from({ length: breite }, (_, spalte) => {
              const index = zeile * breite + spalte;
              const wert = pixel[index] ?? 0;
              const inhalt = ziffernImPixel ? pixelBits(wert, bitProPixel) : "";
              const klassen = { className: "kd-px__zelle kd-num", "data-stufe": stufe(wert, bitProPixel) } as const;
              if (!bedienbar)
                return (
                  <span key={spalte} {...klassen} aria-hidden="true">
                    {inhalt}
                  </span>
                );
              return (
                <div key={spalte} role="gridcell" className="kd-px__gitter">
                  <button
                    type="button"
                    {...klassen}
                    ref={(el) => {
                      knoepfe.current[index] = el;
                    }}
                    tabIndex={index === fokus ? 0 : -1}
                    aria-label={`Zeile ${zeile + 1}, Spalte ${spalte + 1}, ${wertName(wert, bitProPixel)}`}
                    onClick={() => {
                      setFokus(index);
                      antippen(index);
                    }}
                    onKeyDown={(e) => taste(e, index)}
                    onFocus={() => {
                      setFokus(index);
                      onFokus?.(index);
                    }}
                    onBlur={() => onFokus?.(null)}
                    onMouseEnter={() => onFokus?.(index)}
                    onMouseLeave={() => onFokus?.(null)}
                  >
                    {inhalt}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {bedienbar && bitProPixel === 2 && !ohnePinsel && <Pinsel bitProPixel={2} wert={pinsel} onWaehle={setPinsel} />}
      {bits === "darunter" && <BitStrom bits={rasterZuBits({ breite, hoehe, bitProPixel, pixel })} bitProPixel={bitProPixel} trennerNach={breite * bitProPixel} />}
    </div>
  );
}

/** Die vier Pinsel für zwei Bit: weiß 00, hellgrau 01, dunkelgrau 10, schwarz 11 (mit dem Code beschriftet, nicht nur gefärbt) */
export function Pinsel({ wert, onWaehle }: { bitProPixel: 1 | 2; wert: number; onWaehle: (w: number) => void }) {
  return (
    <div className="kd-comp kd-px kd-px-pinsel" role="radiogroup" aria-label="Pinsel">
      {STUFEN_NAMEN.map((name, w) => (
        <button
          key={w}
          type="button"
          role="radio"
          aria-checked={wert === w}
          aria-label={`${name} ${pixelBits(w, 2)}`}
          className="kd-px-pinsel__knopf"
          data-gewaehlt={wert === w ? "ja" : undefined}
          onClick={() => onWaehle(w)}
        >
          <span className="kd-px__zelle kd-px-pinsel__farbe" data-stufe={w} aria-hidden="true" />
          <span className="kd-num kd-px-pinsel__code">{pixelBits(w, 2)}</span>
          <span className="kd-px-pinsel__name">{name}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Eine Bitfolge in Schreibmaschinenschrift, die umbricht. `trennerNach`: neue Zeile nach so vielen Ziffern (die Zeilen des
 * Bildes). `gruppe`: kleiner Abstand nach so vielen Ziffern (bei zwei Bit die Zweierblöcke). `aktiv`: das Pixel, dessen
 * Ziffern hervorgehoben werden.
 */
export function BitStrom({
  bits,
  bitProPixel = 1,
  gruppe,
  trennerNach,
  aktiv,
  beschriftung = "Bitfolge",
}: {
  bits: string;
  bitProPixel?: 1 | 2;
  gruppe?: number;
  trennerNach?: number;
  aktiv?: number | null;
  beschriftung?: string;
}) {
  const laenge = trennerNach && trennerNach > 0 ? trennerNach : bits.length;
  const zeilen: string[] = [];
  for (let i = 0; i < bits.length; i += laenge) zeilen.push(bits.slice(i, i + laenge));
  const von = aktiv === null || aktiv === undefined ? -1 : aktiv * bitProPixel;
  const block = gruppe && gruppe > 0 ? gruppe : bits.length || 1;
  return (
    <p className="kd-px-strom kd-num" data-zeilen={trennerNach ? "ja" : undefined} role="img" aria-label={`${beschriftung}: ${bits}`}>
      {zeilen.map((zeile, k) => (
        <span key={k} className="kd-px-strom__zeile" aria-hidden="true">
          {Array.from({ length: Math.ceil(zeile.length / block) }, (_, b) => {
            const start = k * laenge + b * block;
            return (
              <span key={b} className="kd-px-strom__block" data-gruppe={gruppe ? "ja" : undefined}>
                {[...zeile.slice(b * block, (b + 1) * block)].map((c, i) => {
                  const stelle = start + i;
                  return (
                    <span key={i} data-aktiv={stelle >= von && stelle < von + bitProPixel && von >= 0 ? "ja" : undefined}>
                      {c}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </span>
      ))}
    </p>
  );
}

/**
 * Die Eingabe „Bild als Bitfolge“: ein Feld je Zeile des Bildes. Eine volle Zeile springt zur nächsten, die Rücktaste im
 * leeren Feld zur vorigen. Der Wert ist der Text aller Zeilen, durch ein Leerzeichen verbunden.
 */
export function BitZeilen({
  zeilen,
  breite,
  bitProPixel,
  wert,
  onChange,
  gesperrt,
}: {
  zeilen: number;
  breite: number;
  bitProPixel: 1 | 2;
  wert: string;
  onChange: (wert: string) => void;
  gesperrt?: boolean;
}) {
  const max = breite * bitProPixel;
  const teile = wert.split(" ");
  const reihen = Array.from({ length: zeilen }, (_, i) => teile[i] ?? "");
  const felder = useRef<(HTMLInputElement | null)[]>([]);
  const [springe, setSpringe] = useState<number | null>(null);
  useEffect(() => {
    if (springe !== null) {
      felder.current[springe]?.focus();
      setSpringe(null);
    }
  }, [springe]);
  const schreibe = (neu: string[]) => onChange(neu.join(" "));
  const aendern = (i: number, roh: string) => {
    const ziffern = roh.replace(/[^01]/g, "");
    const neu = [...reihen];
    if (ziffern.length <= max) {
      neu[i] = ziffern;
      schreibe(neu);
      if (ziffern.length === max && i < zeilen - 1) setSpringe(i + 1);
      return;
    }
    // eingefügte lange Folge: auf die folgenden Zeilen verteilen
    let rest = ziffern;
    for (let k = i; k < zeilen && rest.length > 0; k++) {
      neu[k] = rest.slice(0, max);
      rest = rest.slice(max);
    }
    schreibe(neu);
  };
  const einfuegen = (e: ClipboardEvent<HTMLInputElement>, i: number) => {
    const text = e.clipboardData.getData("text");
    if (text.replace(/[^01]/g, "").length > max) {
      e.preventDefault();
      aendern(i, text);
    }
  };
  const taste = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === "Backspace" && reihen[i] === "" && i > 0) {
      e.preventDefault();
      setSpringe(i - 1);
    } else if (e.key === "ArrowUp" && i > 0) {
      e.preventDefault();
      setSpringe(i - 1);
    } else if (e.key === "ArrowDown" && i < zeilen - 1) {
      e.preventDefault();
      setSpringe(i + 1);
    }
  };
  return (
    <div className="kd-comp kd-px-zeilen" role="group" aria-label="Bitfolge, eine Zeile des Bildes pro Feld">
      {reihen.map((reihe, i) => (
        <label key={i} className="kd-px-zeilen__zeile">
          <span className="kd-px-zeilen__name kd-num">Zeile {i + 1}</span>
          <input
            ref={(el) => {
              felder.current[i] = el;
            }}
            className="kd-feld kd-num kd-px-zeilen__feld"
            value={reihe}
            disabled={gesperrt}
            inputMode="numeric"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            size={Math.max(4, max)}
            style={{ "--px-ziffern": Math.max(4, max) } as CSSProperties}
            aria-label={`Zeile ${i + 1}, ${max} Ziffern`}
            onChange={(e) => aendern(i, e.target.value)}
            onPaste={(e) => einfuegen(e, i)}
            onKeyDown={(e) => taste(e, i)}
          />
          <span className="kd-px-zeilen__zaehler kd-num" aria-hidden="true">
            {reihe.length} von {max}
          </span>
        </label>
      ))}
    </div>
  );
}

/** „So geht es“ für Bild-Übungen: das Bild und seine Bitfolge, Zeile für Zeile untereinander */
export function RasterLoesung({ raster, nummern = true }: { raster: Raster; nummern?: boolean }) {
  const zwei = raster.bitProPixel === 2;
  return (
    <div className="kd-px-loesung">
      <Pixelraster {...raster} bits={zwei ? "im-pixel" : "keine"} nummern={nummern} zellen={Math.min(28, standardZelle(raster.breite, false))} />
      <ol className="kd-px-loesung__zeilen kd-num" aria-label="Bitfolge Zeile für Zeile">
        {rasterZeilen(raster).map((zeile, i) => (
          <li key={i}>{zwei ? zeile.replace(/(..)(?=.)/g, "$1 ") : zeile}</li>
        ))}
      </ol>
    </div>
  );
}
