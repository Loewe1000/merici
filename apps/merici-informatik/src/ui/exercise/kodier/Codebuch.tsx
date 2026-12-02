import { useEffect, useState, type ReactNode } from "react";
import TabelleAnzeige from "./TabelleAnzeige";
import "./strichcode.css";
import { EAN_L, EAN_R } from "../../../content/kodier/kapitel/codier-1-ean8";
import type { AufgabeS, TafelArt } from "../../../content/kodier/aufgaben";
import { liesCodebuch, type CodebuchEintrag } from "../../../content/kodier/unbekannteHilfen";
import { ASCII_GROSS_HEX, ASCII_GROSS_TAFEL, ASCII_HEX_ZEICHEN, ASCII_KLEIN_HEX, ASCII_KLEIN_TAFEL, ASCII_TAFEL, BRAILLE_ZAHLZEICHEN, BRAILLE_ZIFFERN, MORSE_ZIFFERN } from "../../../content/kodier/tafeln";
import { MorseAnzeige } from "./Morse";
import BrailleZelle from "./BrailleZelle";
import WinkerFigur from "./WinkerFigur";
import "./codebuch.css";

/**
 * Ein Codebuch als Tabelle: oben der Code, darunter der Klartext. Wer einen Code liest, sucht das Zeichen in der oberen
 * Zeile und liest darunter den Buchstaben. Mit `code` steht der zu lesende Code groß darunter.
 */
export function CodebuchAnzeige({ eintraege, code, wort }: { eintraege: readonly CodebuchEintrag[]; code?: string; wort?: string }) {
  // Höchstens 7 Spalten je Tabelle, gleichmäßig verteilt: Auf dem Handy bleibt das ganze Codebuch ohne Seitwärts-Scrollen sichtbar.
  const bloecke = Math.max(1, Math.ceil(eintraege.length / 7));
  const breite = Math.ceil(eintraege.length / bloecke);
  const teile = Array.from({ length: bloecke }, (_, i) => eintraege.slice(i * breite, (i + 1) * breite));
  return (
    <div className="kd-codebuch" role="group" aria-label="Codebuch">
      <p className="kd-codebuch__titel">Codebuch</p>
      <div className="kd-codebuch__scroll">
        {teile.map((teil, i) => (
          <table key={i} className="kd-codebuch__tabelle">
            <tbody>
              <tr>
                <th scope="row">Code</th>
                {teil.map(([, c]) => (
                  <td key={c} className="kd-num kd-codebuch__code">{c}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">Klartext</th>
                {teil.map(([k, c]) => (
                  <td key={c} className="kd-num kd-codebuch__klar">{k}</td>
                ))}
              </tr>
            </tbody>
          </table>
        ))}
      </div>
      {code && (
        <p className="kd-codebuch__botschaft">
          <span className="kd-codebuch__label">Der Code</span>
          <strong className="kd-num kd-codebuch__zeichen" aria-label={`Code ${[...code].join(" ")}`}>{code}</strong>
        </p>
      )}
      {wort && (
        <p className="kd-codebuch__botschaft">
          <span className="kd-codebuch__label">Das Wort</span>
          <strong className="kd-num kd-codebuch__zeichen" aria-label={`Wort ${[...wort].join(" ")}`}>{wort}</strong>
        </p>
      )}
    </div>
  );
}

/** Schmaler Bildschirm (Handy): Tafeln zeigen dann weniger Spalten je Block, damit nichts abgeschnitten wird */
export function useSchmal(maxBreite = 480): boolean {
  const [schmal, setSchmal] = useState(() => typeof window !== "undefined" && !!window.matchMedia?.(`(max-width: ${maxBreite}px)`).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(`(max-width: ${maxBreite}px)`);
    if (!mq) return;
    const f = () => setSchmal(mq.matches);
    mq.addEventListener?.("change", f);
    return () => mq.removeEventListener?.("change", f);
  }, [maxBreite]);
  return schmal;
}

/** Eine Spalte der Zeichen-Tafel: oben das Zeichen, unten sein Code (Text oder Bild) */
export interface TafelSpalte {
  schluessel: string;
  oben: string;
  unten: ReactNode;
  /** Für Screenreader, z. B. „Ziffer 5: kurz kurz kurz kurz kurz“ */
  beschreibung?: string;
}

/**
 * Eine Zeichen-Tafel als Tabelle (wie das Codebuch, nur mit frei wählbaren Zeilenüberschriften und Bildern in der unteren
 * Zeile). Höchstens `proBlock` Spalten je Tabelle, damit sie auf dem Handy ohne Seitwärts-Scrollen passt.
 */
export function TafelTabelle({
  spalten,
  obenName,
  untenName,
  proBlock = 7,
  beschriftung,
  raster = false,
  klasse,
}: {
  spalten: readonly TafelSpalte[];
  obenName: string;
  untenName: string;
  proBlock?: number;
  beschriftung: string;
  /** Statt Tabelle ein umbrechendes Raster aus Kärtchen (Zeichen oben, Bild darunter): nichts wird abgeschnitten */
  raster?: boolean;
  /** Zusätzliche Klasse am Tafelkasten (z. B. für die größeren ASCII-Tafeln) */
  klasse?: string;
}) {
  if (raster)
    return (
      <div className={`kd-codebuch kd-zeichentafel${klasse ? ` ${klasse}` : ""}`} role="group" aria-label={beschriftung}>
        <ul className="kd-zeichenraster" data-n={spalten.length}>
          {spalten.map((sp) => (
            <li key={sp.schluessel} className="kd-zeichenraster__karte" aria-label={sp.beschreibung}>
              <span className="kd-num kd-zeichenraster__oben">{sp.oben}</span>
              <span className="kd-zeichenraster__unten">{sp.unten}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  const bloecke = Math.max(1, Math.ceil(spalten.length / proBlock));
  // gleichmäßig verteilen: nie ein einzelnes Zeichen allein in der letzten Tabelle
  const teile: (readonly TafelSpalte[])[] = [];
  for (let i = 0, start = 0; i < bloecke; i++) {
    const n = Math.floor(spalten.length / bloecke) + (i < spalten.length % bloecke ? 1 : 0);
    teile.push(spalten.slice(start, start + n));
    start += n;
  }
  return (
    <div className={`kd-codebuch kd-zeichentafel${klasse ? ` ${klasse}` : ""}`} role="group" aria-label={beschriftung}>
      <div className="kd-codebuch__scroll">
        {teile.map((teil, i) => (
          <table key={i} className="kd-codebuch__tabelle">
            <tbody>
              <tr>
                <th scope="row">{obenName}</th>
                {teil.map((sp) => (
                  <td key={sp.schluessel} className="kd-num kd-codebuch__klar" aria-label={sp.beschreibung}>
                    {sp.oben === " " ? <span className="kd-zeichentafel__leer" aria-label="Leerzeichen">␣</span> : sp.oben}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">{untenName}</th>
                {teil.map((sp) => (
                  <td key={sp.schluessel} className="kd-num kd-codebuch__code">{sp.unten}</td>
                ))}
              </tr>
            </tbody>
          </table>
        ))}
      </div>
    </div>
  );
}

/** Zeichen-Tafel nach Art: Morse-Ziffern, Braille-Zahlen (mit Zahlzeichen) oder ASCII-Tabelle. Weitere Arten hier ergänzen. */
export function ZeichenTafel({ art }: { art: Extract<TafelArt, "morse-ziffern" | "brailleZahl" | "ascii" | "asciiKlein" | "asciiHex" | "ean8"> }) {
  const schmal = useSchmal();
  const breit = !useSchmal(1399);
  const proBlock = schmal ? 5 : breit ? 13 : 7;
  if (art === "morse-ziffern")
    return (
      <TafelTabelle
        beschriftung="Morsecode, Ziffern 0 bis 9"
        obenName="Ziffer"
        untenName="Morse"
        raster
        spalten={MORSE_ZIFFERN.map(([z, code]) => ({ schluessel: z, oben: z, unten: <MorseAnzeige code={code} beschriftung={`Ziffer ${z}`} />, beschreibung: `Ziffer ${z}` }))}
      />
    );
  if (art === "brailleZahl")
    return (
      <div className="kd-zeichentafel kd-zeichentafel--braille">
        <p className="kd-zeichentafel__zahlzeichen">
          <BrailleZelle punkte={BRAILLE_ZAHLZEICHEN} breite={44} zeigeNummern={false} beschriftung="Zahlzeichen" />
          <span>
            <strong>Zahlzeichen</strong> (Punkte 3, 4, 5, 6). Es steht vor der Zahl. Danach bedeuten die Zellen die Ziffern.
          </span>
        </p>
        <TafelTabelle
          beschriftung="Braille-Schrift, Ziffern 0 bis 9"
          obenName="Ziffer"
          untenName="Zelle"
          raster
          spalten={BRAILLE_ZIFFERN.map(([z, punkte]) => ({ schluessel: z, oben: z, unten: <BrailleZelle punkte={punkte} breite={52} zeigeNummern={false} beschriftung={`Ziffer ${z}`} />, beschreibung: `Ziffer ${z}` }))}
        />
      </div>
    );
  if (art === "ean8")
    return (
      <div className="kd-zeichentafel kd-zeichentafel--ean8">
        <TabelleAnzeige kopf={["Ziffer", "L-Code", "R-Code"]} zeilen={EAN_L.map((c, i) => [String(i), c, EAN_R[i]])} />
        <p className="kd-klein">Links gilt der L-Code, rechts der R-Code. Schwarz ist 1, weiß ist 0. Der R-Code ist der L-Code mit jedem Bit umgedreht.</p>
      </div>
    );
  if (art === "asciiHex")
    return (
      <>
        <TafelTabelle
          beschriftung="ASCII-Tabelle mit Hex, Leerzeichen, Satzzeichen und Zeilenumbruch"
          obenName="Zeichen"
          untenName="Hex"
          proBlock={proBlock}
          klasse="kd-zeichentafel--ascii"
          spalten={ASCII_HEX_ZEICHEN.map(([z, hex, name]) => ({ schluessel: z, oben: z, unten: hex, beschreibung: `${name}: ${hex}` }))}
        />
        <p className="kd-klein">↵ ist der Zeilenumbruch, Hex 0A.</p>
        <TafelTabelle
          beschriftung="ASCII-Tabelle mit Hex, große Buchstaben"
          obenName="Groß"
          untenName="Hex"
          proBlock={proBlock}
          klasse="kd-zeichentafel--ascii"
          spalten={ASCII_GROSS_HEX.map(([z, hex]) => ({ schluessel: z, oben: z, unten: hex, beschreibung: `${z} groß: ${hex}` }))}
        />
        <TafelTabelle
          beschriftung="ASCII-Tabelle mit Hex, kleine Buchstaben"
          obenName="Klein"
          untenName="Hex"
          proBlock={proBlock}
          klasse="kd-zeichentafel--ascii"
          spalten={ASCII_KLEIN_HEX.map(([z, hex]) => ({ schluessel: z, oben: z, unten: hex, beschreibung: `${z} klein: ${hex}` }))}
        />
      </>
    );
  if (art === "asciiKlein")
    return (
      <>
        <TafelTabelle
          beschriftung="ASCII-Tabelle, große Buchstaben mit dezimaler Nummer"
          obenName="Groß"
          untenName="Nummer"
          proBlock={proBlock}
          klasse="kd-zeichentafel--ascii"
          spalten={ASCII_GROSS_TAFEL.map(([z, nummer]) => ({ schluessel: z, oben: z, unten: String(nummer), beschreibung: `${z} groß: ${nummer}` }))}
        />
        <TafelTabelle
          beschriftung="ASCII-Tabelle, kleine Buchstaben mit dezimaler Nummer"
          obenName="Klein"
          untenName="Nummer"
          proBlock={proBlock}
          klasse="kd-zeichentafel--ascii"
          spalten={ASCII_KLEIN_TAFEL.map(([z, nummer]) => ({ schluessel: z, oben: z, unten: String(nummer), beschreibung: `${z} klein: ${nummer}` }))}
        />
      </>
    );
  return (
    <TafelTabelle
      beschriftung="ASCII-Tabelle: Leerzeichen, Ziffern und Großbuchstaben mit dezimaler Nummer"
      obenName="Zeichen"
      untenName="Nummer"
      proBlock={proBlock}
      klasse="kd-zeichentafel--ascii"
      spalten={ASCII_TAFEL.map(([z, nummer]) => ({ schluessel: z, oben: z, unten: String(nummer), beschreibung: `${z === " " ? "Leerzeichen" : z}: ${nummer}` }))}
    />
  );
}

/** Eigene Zeichentafel einer Aufgabe (z. B. die Bergzeichen): oben die Bedeutung, darunter die Winkerfigur. */
export function EigeneTafel({ tabelle }: { tabelle: NonNullable<AufgabeS["tabelle"]> }) {
  return (
    <TafelTabelle
      beschriftung="Zeichentafel mit Winkerfiguren und ihrer Bedeutung"
      obenName="Bedeutung"
      untenName="Figur"
      klasse="kd-zeichentafel--figuren"
      raster
      spalten={tabelle.map((t, i) => ({
        schluessel: String(i),
        oben: t.text,
        unten: t.anzeige.art === "winker" ? <WinkerFigur links={t.anzeige.folge[0][0]} rechts={t.anzeige.folge[0][1]} breite={150} schlicht beschriftung={t.text} /> : null,
        beschreibung: t.text,
      }))}
    />
  );
}

/** Der Hilfetext über den Zuordnungskarten: ein Codebuch wird als Tabelle gezeigt, alles andere als Satz. */
export function HilfeText({ text }: { text: string }) {
  const buch = liesCodebuch(text);
  if (buch) return <CodebuchAnzeige eintraege={buch.eintraege} code={buch.code} wort={buch.wort} />;
  return <p className="kd-klein kd-zuordnung__hilfe">{text}</p>;
}

/**
 * Die Daten der Runde in einer Programmaufgabe der Codierwerkstatt. Das Zielwort bleibt verborgen; wer es sehen will,
 * schreibt das Programm. Nach dem Lösen steht die Botschaft darunter.
 */
/** Ein Alphabet in Blöcken zu je 5 Zeichen: leichter zu zählen, bricht nur zwischen den Blöcken um */
function Fuenferbloecke({ text }: { text: string }) {
  const zeichen = [...text];
  const bloecke: string[] = [];
  for (let i = 0; i < zeichen.length; i += 5) bloecke.push(zeichen.slice(i, i + 5).join(""));
  return (
    <>
      {bloecke.map((b, i) => (
        <span key={i} className="kd-daten__block" aria-hidden="true">{b}</span>
      ))}
    </>
  );
}

export function DatenKarte({
  art,
  code,
  klar,
  codeAlphabet,
  botschaft,
}: {
  art: "codebuch" | "verdoppeln" | "alphabetnummer";
  code: string;
  klar?: string;
  codeAlphabet?: string;
  botschaft?: string;
}) {
  return (
    <section className="kd-daten" aria-label="Die Daten deiner Runde">
      <p className="kd-daten__kopf">Die Daten deiner Runde</p>
      {art === "alphabetnummer" && klar && (
        <p className="kd-daten__zeile">
          <span className="kd-daten__label">Alphabet</span>
          <span className="kd-num kd-daten__folge" aria-label={`Alphabet ${[...klar].join(" ")}`}><Fuenferbloecke text={klar} /></span>
        </p>
      )}
      {art === "codebuch" && klar && codeAlphabet && (
        <>
          <p className="kd-daten__zeile">
            <span className="kd-daten__label">Klar-Alphabet</span>
            <span className="kd-num kd-daten__folge" aria-label={`Klar-Alphabet ${[...klar].join(" ")}`}><Fuenferbloecke text={klar} /></span>
          </p>
          <p className="kd-daten__zeile">
            <span className="kd-daten__label">Code-Alphabet</span>
            <span className="kd-num kd-daten__folge" aria-label={`Code-Alphabet ${[...codeAlphabet].join(" ")}`}><Fuenferbloecke text={codeAlphabet} /></span>
          </p>
        </>
      )}
      <p className="kd-daten__zeile">
        <span className="kd-daten__label">Code</span>
        <strong className="kd-num kd-daten__folge kd-daten__folge--code" aria-label={`Code ${[...code].join(" ")}`}>
          {art === "alphabetnummer" && /^\d+$/.test(code)
            ? (code.match(/\d{1,2}/g) ?? []).map((paar, i) => <span key={i} className="kd-daten__paar" aria-hidden="true">{paar}</span>)
            : code}
        </strong>
      </p>
      {botschaft && (
        <p className="kd-daten__botschaft" role="status">
          Die Botschaft lautet <strong className="kd-num">{botschaft}</strong>.
        </p>
      )}
    </section>
  );
}
