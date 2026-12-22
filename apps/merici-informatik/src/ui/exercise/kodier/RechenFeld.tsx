import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, CircleAlert, Minus, Plus } from "lucide-react";
import {
  divisionsZeilen,
  pruefeRechenweg,
  restWert,
  restZiffern,
  ziffer,
  type DivisionsZeile,
  type EingabeZeile,
  type ZeilenStatus,
} from "../../../content/kodier/zahlen";
import "./kodier.css";
import "./zahlen.css";

/**
 * Gerüst des Rechenfelds: voll = Dividend und Divisor stehen da, halb = der Divisor steht da und die Dividenden
 * trägt das Kind selbst ein (die erste Zahl steht in der Aufgabe), leer = alles selbst, neue Zeilen per Knopf.
 */
export type Huelle = "voll" | "halb" | "leer";

export interface RechenStand {
  zeilen: EingabeZeile[];
  ergebnis: string;
  /** Alle Zeilen richtig bis zum Quotienten 0 */
  zeilenFertig: boolean;
}

const leereZeile = (): EingabeZeile => ({ dividend: "", divisor: "", quotient: "", rest: "" });

export type RestKettenModus = false | "reihenfolge" | "voll";

/**
 * Die Reste als Kette von unten nach oben, mit Pfeil. Als Hilfe nach einem falschen Ergebnis zeigt sie nur die
 * Reihenfolge („Rest aus Zeile 2, dann Zeile 1“), nicht die Ziffern; erst nach dem Lösen stehen die Ziffern da.
 */
function RestKette({ zeilen, basis, modus }: { zeilen: readonly DivisionsZeile[]; basis: number; modus: "reihenfolge" | "voll" }) {
  const unten = [...zeilen].map((z, i) => ({ z, nr: i + 1 })).reverse();
  const voll = modus === "voll";
  return (
    <div
      className="kd-restkette"
      role="group"
      aria-label={voll ? `Die Reste: ${restZiffern(zeilen)}` : `Die Reste: ${unten.map((u) => `Rest aus Zeile ${u.nr}`).join(", dann ")}`}
    >
      <span className="kd-restkette__titel">Reste</span>
      <ol className="kd-restkette__liste">
        {unten.map(({ z, nr }, i) => (
          <li key={nr} className="kd-restkette__rest kd-num" style={{ animationDelay: `${i * 160}ms` }}>
            {voll ? (
              <>
                {ziffer(z.rest)}
                {basis > 10 && z.rest > 9 && <span className="kd-klein">({z.rest})</span>}
              </>
            ) : (
              <span className="kd-restkette__zeile">Rest aus Zeile {nr}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function StatusZeichen({ status }: { status: ZeilenStatus | undefined }) {
  if (status === "richtig")
    return (
      <span className="kd-status kd-status--ok" role="img" aria-label="Zeile stimmt">
        <Check size={18} aria-hidden="true" />
      </span>
    );
  if (status === "falsch" || status === "folgefehler")
    return (
      <span className="kd-status kd-status--nochmal" role="img" aria-label="Zeile noch einmal prüfen">
        <CircleAlert size={18} aria-hidden="true" />
      </span>
    );
  return <span className="kd-status" aria-hidden="true" />;
}

/**
 * Das Rest-Feld nimmt bis zu zwei Ziffern (bei Basis 16 auch A bis F) an, auch einen zu großen Rest: Er steht oft für einen
 * zu kleinen Quotienten (27 : 2 = 11 Rest 5) und bekommt dann einen Hinweis, statt still verschluckt zu werden.
 */
const reinigeRest = (text: string, basis: number): string =>
  basis <= 10 ? text.replace(/[^0-9]/g, "").slice(0, 2) : text.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 2);

/** Zahlwert des getippten Rests: Ziffernfolgen dezimal (auch zu große wie 17), sonst eine Hex-Ziffer. */
const restZahl = (text: string): number => (/^[0-9]+$/.test(text.trim()) ? Number(text.trim()) : restWert(text));

/** Das Ergebnis-Feld: bei Basis 2 nur 0 und 1, bis Basis 10 nur Ziffern, bei Basis 16 auch A bis F. */
const reinigeErgebnis = (text: string, basis: number): string =>
  basis <= 10 ? text.replace(basis === 2 ? /[^01]/g : /[^0-9]/g, "").slice(0, 10) : text.toUpperCase().replace(/[^0-9A-F]/g, "").slice(0, 10);

const KOPF = (
  <p className="kd-rechenfeld__kopf" aria-hidden="true">
    <span>Dividend</span>
    <span />
    <span>Divisor</span>
    <span />
    <span>Quotient</span>
    <span>Rest</span>
    <span />
  </p>
);

/**
 * Rechenfeld für die Divisionsmethode. Im Modus „eingabe“ **wächst** es mit der Rechnung: Eine Zeile erscheint erst,
 * wenn die Zeile darüber stimmt (nicht im leeren Gerüst). Im Modus „anzeige“ zeigt es eine fertige Rechnung, auf Wunsch
 * mit anklickbaren Zeilen (Fehler finden). Die Restkette „von unten nach oben“ erscheint nur, wenn `restKette` gesetzt
 * ist (z. B. als Hilfe nach einem falschen Ergebnis), damit das Lesen von unten nach oben Denkarbeit bleibt.
 */
export default function RechenFeld({
  zahl,
  basis,
  modus,
  huelle = "voll",
  zeilen: gezeigt,
  markierbar,
  zeigeKopf = true,
  gewaehlt,
  aufloesung,
  onWaehle,
  mitErgebnis = true,
  quotientSteller = false,
  restKette = false,
  ergebnis: gezeigtesErgebnis,
  start,
  onChange,
  gesperrt,
}: {
  zahl: number;
  basis: number;
  modus: "eingabe" | "anzeige";
  huelle?: Huelle;
  /** Anzeige: die Zeilen der (vielleicht fehlerhaften) Rechnung */
  zeilen?: readonly DivisionsZeile[];
  markierbar?: boolean;
  /** Spaltenköpfe „Dividend : Divisor = Quotient Rest“ zeigen */
  zeigeKopf?: boolean;
  gewaehlt?: number;
  /** Anzeige: das Ergebnis, wie es aus den Resten gelesen wurde; eine weitere anklickbare Stelle mit dem Index `zeilen.length` */
  ergebnis?: string;
  /** Nach dem Lösen: welche Stelle wirklich falsch war (Zeile oder Ergebnis) */
  aufloesung?: { fehlerIndex: number };
  onWaehle?: (index: number) => void;
  /** Eingabe: nach den Zeilen ein Feld für das Ergebnis */
  mitErgebnis?: boolean;
  /** Eingabe: Quotient mit −/+ einstellen statt tippen (Leicht-Stufe) */
  quotientSteller?: boolean;
  /** Eingabe: die Restkette als Hilfe zeigen (nur die Reihenfolge oder mit Ziffern) */
  restKette?: RestKettenModus;
  /** Eingabe: mit diesem Stand weiterrechnen (pausierte Runde, Rückschau) */
  start?: RechenStand;
  onChange?: (stand: RechenStand) => void;
  gesperrt?: boolean;
}) {
  const richtig = useMemo(() => divisionsZeilen(zahl, basis), [zahl, basis]);
  const [zeilen, setZeilen] = useState<EingabeZeile[]>(() => start?.zeilen?.length ? start.zeilen : [
    {
      dividend: huelle === "leer" ? "" : String(zahl),
      divisor: huelle === "leer" ? "" : undefined,
      quotient: quotientSteller ? "0" : "",
      rest: "",
    },
  ]);
  const [ergebnis, setErgebnis] = useState(start?.ergebnis ?? "");
  const bereich = useRef<HTMLDivElement>(null);

  const pruefung = useMemo(() => pruefeRechenweg(zahl, basis, zeilen), [zahl, basis, zeilen]);
  const vollstaendig = (z: EingabeZeile) =>
    z.dividend.trim() !== "" && z.quotient.trim() !== "" && z.rest.trim() !== "" && (z.divisor === undefined || z.divisor.trim() !== "");

  // Wachsen: Die nächste Zeile erscheint, sobald die letzte stimmt und der Quotient nicht 0 ist (nicht im leeren Gerüst).
  useEffect(() => {
    if (modus !== "eingabe" || huelle === "leer") return;
    const letzte = zeilen.length - 1;
    if (pruefung.status[letzte] === "richtig" && vollstaendig(zeilen[letzte]) && Number(zeilen[letzte].quotient) !== 0) {
      const naechster = zeilen[letzte].quotient.trim();
      setZeilen((alt) => [...alt, { dividend: huelle === "voll" ? naechster : "", quotient: quotientSteller ? "0" : "", rest: "" }]);
    }
  }, [pruefung, zeilen, huelle, modus, quotientSteller]);

  useEffect(() => {
    onChange?.({ zeilen, ergebnis, zeilenFertig: pruefung.fertig });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zeilen, ergebnis, pruefung.fertig]);

  // Fokus auf das erste leere Feld der neuen Zeile
  const zeilenZahl = zeilen.length;
  useEffect(() => {
    if (modus !== "eingabe" || zeilenZahl < 2) return;
    const feld = bereich.current?.querySelector<HTMLInputElement>(`[data-zeile="${zeilenZahl - 1}"][data-leer="ja"]`);
    feld?.focus();
  }, [zeilenZahl, modus]);

  const setze = (i: number, feld: keyof EingabeZeile, wert: string) =>
    setZeilen((alt) =>
      alt.map((z, k) =>
        k === i ? { ...z, [feld]: feld === "rest" ? reinigeRest(wert, basis) : wert.replace(/[^0-9]/g, "").slice(0, 4) } : z,
      ),
    );

  // Enter springt zum nächsten Feld (Zahlenblock am Handy)
  const taste = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const felder = [...(bereich.current?.querySelectorAll<HTMLInputElement>("input:not(:disabled)") ?? [])];
    const naechstes = felder[felder.indexOf(e.currentTarget) + 1];
    if (!naechstes) return;
    e.preventDefault();
    e.stopPropagation();
    naechstes.focus();
  };

  if (modus === "anzeige") {
    const quelle = gezeigt ?? richtig;
    return (
      <div className="kd-comp kd-rechenfeld" ref={bereich} data-modus="anzeige" data-kopf={zeigeKopf ? "ja" : undefined}>
        {zeigeKopf && KOPF}
        <ol className="kd-rechenfeld__zeilen" aria-label={`Divisionsmethode für ${zahl} durch ${basis}`}>
          {quelle.map((z, i) => {
            const istGewaehlt = gewaehlt === i;
            const klasse = aufloesung !== undefined && i === aufloesung.fehlerIndex ? "fehler" : undefined;
            const inhalt = (
              <>
                <span className="kd-zahl kd-num">{z.dividend}</span>
                <span className="kd-op">:</span>
                <span className="kd-zahl kd-num">{z.divisor}</span>
                <span className="kd-op">=</span>
                <span className="kd-zahl kd-num">{z.quotient}</span>
                <span className="kd-op kd-op--rest">Rest</span>
                <span className="kd-zahl kd-num">{z.rest}</span>
              </>
            );
            const zusatz = klasse === "fehler" ? ", hier liegt der Fehler" : "";
            return (
              <li key={i} className="kd-zeile" data-gewaehlt={istGewaehlt ? "ja" : undefined} data-aufloesung={klasse}>
                {markierbar ? (
                  <button
                    type="button"
                    className="kd-zeile__knopf"
                    aria-pressed={istGewaehlt}
                    aria-label={`Zeile ${i + 1}: ${z.dividend} geteilt durch ${z.divisor} ist ${z.quotient} Rest ${z.rest}${zusatz}`}
                    disabled={gesperrt}
                    onClick={() => onWaehle?.(i)}
                  >
                    {inhalt}
                    {klasse === "fehler" && (
                      <span className="kd-zeile__marke kd-zeile__marke--fehler">
                        <CircleAlert size={16} aria-hidden="true" /> Hier liegt der Fehler
                      </span>
                    )}
                  </button>
                ) : (
                  <div className="kd-zeile__knopf kd-zeile__knopf--still">{inhalt}</div>
                )}
              </li>
            );
          })}
          {gezeigtesErgebnis !== undefined && (
            <li
              className="kd-zeile"
              data-gewaehlt={gewaehlt === quelle.length ? "ja" : undefined}
              data-aufloesung={aufloesung !== undefined && aufloesung.fehlerIndex === quelle.length ? "fehler" : undefined}
            >
              <button
                type="button"
                className="kd-zeile__knopf kd-zeile__knopf--ergebnis"
                aria-pressed={gewaehlt === quelle.length}
                aria-label={`Ergebnis: ${gezeigtesErgebnis}, aus den Resten gelesen${
                  aufloesung !== undefined && aufloesung.fehlerIndex === quelle.length ? ", hier liegt der Fehler" : ""
                }`}
                disabled={gesperrt}
                onClick={() => onWaehle?.(quelle.length)}
              >
                <span className="kd-op">Ergebnis</span>
                <span className="kd-zahl kd-num kd-zahl--breit">{gezeigtesErgebnis}</span>
                {aufloesung !== undefined && aufloesung.fehlerIndex === quelle.length && (
                  <span className="kd-zeile__marke kd-zeile__marke--fehler">
                    <CircleAlert size={16} aria-hidden="true" /> Hier liegt der Fehler
                  </span>
                )}
              </button>
            </li>
          )}
        </ol>
      </div>
    );
  }

  const letzte = zeilen[zeilen.length - 1];
  const nochZeile = huelle === "leer" && pruefung.status[zeilen.length - 1] === "richtig" && Number(letzte.quotient) !== 0;
  const hinweisFuer = (z: EingabeZeile, status: ZeilenStatus | undefined): string | undefined => {
    if (status === "folgefehler") return "Der Dividend ist der Quotient der Zeile darüber.";
    if (status !== "falsch") return undefined;
    const d = Number(z.dividend);
    const b = z.divisor === undefined ? basis : Number(z.divisor);
    if (z.divisor !== undefined && b !== basis) return `Du teilst durch ${basis}, nicht durch ${z.divisor}.`;
    if (!Number.isInteger(d)) return "Trage den Dividenden ein.";
    const r = restZahl(z.rest);
    if (Number.isInteger(r) && r >= b) {
      const zuKlein = Number.isInteger(Number(z.quotient)) && Number(z.quotient) < Math.floor(d / b);
      return `Der Rest muss kleiner als ${b} sein.${zuKlein ? ` ${b} passt noch öfter in ${d}.` : ""}`;
    }
    if (Number.isNaN(r)) return basis > 10 ? "Ein Rest ist eine Ziffer von 0 bis F oder eine Zahl von 10 bis 15." : `Ein Rest ist eine Ziffer von 0 bis ${basis - 1}.`;
    if (Number(z.quotient) !== Math.floor(d / b)) return `Quotient: Wie oft passt ${b} ganz in ${d}?`;
    return `Rest: Was bleibt übrig, wenn du den Quotienten mal ${b} von ${d} abziehst?`;
  };
  return (
    <div className="kd-comp kd-rechenfeld" ref={bereich} data-kopf={zeigeKopf ? "ja" : undefined} data-huelle={huelle} data-steller={quotientSteller ? "ja" : undefined}>
      {zeigeKopf && KOPF}
      <ol className="kd-rechenfeld__zeilen" aria-label={`Deine Rechnung: ${zahl} durch ${basis} mit der Divisionsmethode`}>
        {zeilen.map((z, i) => {
          const status = vollstaendig(z) ? pruefung.status[i] : undefined;
          const dividendFest = huelle === "voll" || (huelle === "halb" && i === 0);
          const divisorFest = z.divisor === undefined;
          const leerFeld = (feld: "dividend" | "quotient" | "rest" | "divisor") => ((z[feld] ?? "") === "" ? "ja" : "nein");
          const hinweis = hinweisFuer(z, status);
          // Probe zum Nachrechnen: Das Produkt hilft beim Einstellen des Quotienten und beim Rest.
          const d = Number(z.dividend);
          const q = Number(z.quotient);
          const rest = restZahl(z.rest);
          const probe =
            z.dividend.trim() !== "" && z.quotient.trim() !== "" && Number.isInteger(d) && Number.isInteger(q)
              ? `${basis} · ${q} = ${basis * q}`
              : undefined;
          const probeSumme =
            probe && z.rest.trim() !== "" && Number.isInteger(rest)
              ? `${basis} · ${q} = ${basis * q}, ${basis * q} + ${rest} = ${basis * q + rest}`
              : undefined;
          return (
            <li key={i} className="kd-zeile kd-zeile--neu" data-status={status}>
              <div className="kd-zeile__knopf kd-zeile__knopf--still">
                {dividendFest ? (
                  <span className="kd-zahl kd-num">{z.dividend}</span>
                ) : (
                  <input
                    className="kd-feld kd-num"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`Zeile ${i + 1}, Dividend`}
                    value={z.dividend}
                    disabled={gesperrt}
                    data-zeile={i}
                    data-leer={leerFeld("dividend")}
                    onKeyDown={taste}
                    onChange={(e) => setze(i, "dividend", e.target.value)}
                  />
                )}
                <span className="kd-op">:</span>
                {divisorFest ? (
                  <span className="kd-zahl kd-num">{basis}</span>
                ) : (
                  <input
                    className="kd-feld kd-num"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`Zeile ${i + 1}, Divisor`}
                    value={z.divisor}
                    disabled={gesperrt}
                    data-zeile={i}
                    data-leer={leerFeld("divisor")}
                    onKeyDown={taste}
                    onChange={(e) => setze(i, "divisor", e.target.value)}
                  />
                )}
                <span className="kd-op">=</span>
                {quotientSteller ? (
                  <span className="kd-steller" role="group" aria-label={`Zeile ${i + 1}, Quotient einstellen`}>
                    <button
                      type="button"
                      className="kd-steller__knopf"
                      aria-label={`Zeile ${i + 1}, Quotient verkleinern`}
                      disabled={gesperrt || q <= 0}
                      onClick={() => setze(i, "quotient", String(Math.max(0, q - 1)))}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <span className="kd-feld kd-feld--steller kd-num" aria-live="polite">
                      {z.quotient || "0"}
                    </span>
                    <button
                      type="button"
                      className="kd-steller__knopf"
                      aria-label={`Zeile ${i + 1}, Quotient vergrößern`}
                      disabled={gesperrt || q >= 15}
                      onClick={() => setze(i, "quotient", String(Math.min(15, q + 1)))}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </span>
                ) : (
                  <input
                    className="kd-feld kd-num"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label={`Zeile ${i + 1}, Quotient`}
                    value={z.quotient}
                    disabled={gesperrt}
                    data-zeile={i}
                    data-leer={leerFeld("quotient")}
                    onKeyDown={taste}
                    onChange={(e) => setze(i, "quotient", e.target.value)}
                  />
                )}
                <span className="kd-op kd-op--rest">Rest</span>
                <input
                  className="kd-feld kd-num"
                  inputMode={basis > 10 ? "text" : "numeric"}
                  autoComplete="off"
                  autoCapitalize={basis > 10 ? "characters" : undefined}
                  aria-label={basis > 10 ? `Zeile ${i + 1}, Rest (Zahl oder Buchstabe)` : `Zeile ${i + 1}, Rest`}
                  value={z.rest}
                  disabled={gesperrt}
                  data-zeile={i}
                  data-leer={leerFeld("rest")}
                  onKeyDown={taste}
                  onChange={(e) => setze(i, "rest", e.target.value)}
                />
                <StatusZeichen status={status} />
              </div>
              {(probe || probeSumme) && (
                <p className="kd-zeile__probe">
                  <span>Probe:</span> {probeSumme ?? probe}
                </p>
              )}
              <p className="kd-zeile__hinweis" role="status" aria-live="polite">
                {hinweis}
              </p>
            </li>
          );
        })}
      </ol>
      {nochZeile && !gesperrt && (
        <button
          type="button"
          className="kd-knopf kd-knopf--leise"
          onClick={() => setZeilen((alt) => [...alt, { ...leereZeile(), quotient: quotientSteller ? "0" : "" }])}
        >
          <Plus size={16} aria-hidden="true" /> Neue Zeile
        </button>
      )}
      {pruefung.fertig && (
        <>
          {restKette && <RestKette zeilen={richtig} basis={basis} modus={restKette} />}
          {mitErgebnis && (
            <label className="kd-ergebnis">
              <span>Ergebnis</span>
              <input
                className="kd-feld kd-feld--breit kd-num"
                autoComplete="off"
                inputMode={basis > 10 ? "text" : "numeric"}
                autoCapitalize={basis > 10 ? "characters" : undefined}
                value={ergebnis}
                disabled={gesperrt}
                onKeyDown={taste}
                onChange={(e) => setErgebnis(reinigeErgebnis(e.target.value, basis))}
                aria-label={`Ergebnis zur Basis ${basis}`}
              />
            </label>
          )}
        </>
      )}
    </div>
  );
}
