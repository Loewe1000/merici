// Bausteine der Informatik im gemeinsamen Aufgabenformat: `kodierbild` (Code, Tabelle, Graph, Programm, Farbe …), `kodierbuehne` (was
// gegeben ist), `kodierhilfe` (Tafel, Codebuch), `kodierweg` (Lösungsweg als Bild) und `kodierfeld` (Gerät einstellen, tippen, Fehler
// antippen, Rechenweg, Lückentext, Tabelle, Programm). Geprüft wird nie hier (content/check.ts).
import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useGap, useHintLevel } from "@schule/luecken/src/ui/content/gaps";
import type { Anzeige, Aufgabe, AufgabeB, AufgabeE, AufgabeF, AufgabeK, AufgabeR, AufgabeT, TafelArt } from "../../content/kodier/aufgaben";
import { richtigeAntwort } from "../../content/kodier/antworten";
import { BUCHSTABEN, MORSE, type BraillePunkte, type Winkerpaar } from "../../content/kodier/codes";
import { startEingabe, type KodierEingabe, type KodierLuecke } from "../../content/kodier/luecken";
import { leereEingabe, zeichenAnzahl, zeichenNamen, zeichenStimmt } from "../../content/kodier/mehrzeichen";
import { luckenErgebnis, zellenErgebnis } from "../../content/kodier/pruefen";
import { falscheZeilen } from "../../content/kodier/raster";
import { TAFEL_TITEL } from "../../content/kodier/tafeln";
import { bits as bitsListe, bitsZuZahl, zuBasis } from "../../content/kodier/zahlen";
import { antwortText, type Eingaben } from "../../content/kodier/zusammenfassung";
import AnzeigeBild from "../exercise/kodier/Anzeige";
import BrailleZelle, { BrailleTafel } from "../exercise/kodier/BrailleZelle";
import { EigeneTafel, HilfeText, useSchmal, ZeichenTafel } from "../exercise/kodier/Codebuch";
import Denkfrage from "../exercise/kodier/Denkfrage";
import Farbmischer, { Farbfeld, type Rgb } from "../exercise/kodier/Farbe";
import { FreimaurerTafel } from "../exercise/kodier/Freimaurer";
import HexBloecke, { HexTafel } from "../exercise/kodier/HexBloecke";
import Lampen from "../exercise/kodier/Lampen";
import Loesungsweg from "../exercise/kodier/Loesungsweg";
import Luecken from "../exercise/kodier/Luecken";
import { MorseAnzeige, MorseEingabe, MorseTafel, WortgrenzeFeld } from "../exercise/kodier/Morse";
import Pixelraster, { BitStrom, BitZeilen } from "../exercise/kodier/Pixelraster";
import RechenFeld, { type RechenStand } from "../exercise/kodier/RechenFeld";
import RgbEingabe from "../exercise/kodier/RgbEingabe";
import SchalterReihe from "../exercise/kodier/SchalterReihe";
import SequenzFeld from "../exercise/kodier/SequenzFeld";
import StellenFeld from "../exercise/kodier/StellenFeld";
import TabellenEingabe from "../exercise/kodier/TabellenEingabe";
import { WinkerFeld, WinkerTafel } from "../exercise/kodier/WinkerFigur";
import ZeichenLeiste from "../exercise/kodier/ZeichenLeiste";
import "../exercise/kodier/kodier.css";
import "../exercise/kodier/aufgabe.css";
import "../exercise/kodier/bausteine.css";

const KodierProgramm = lazy(() => import("../exercise/kodier/KodierProgramm"));

/** Aufgaben, deren gegebene Zahl allein in der Bühne steht: groß zeigen */
const GROSSE_ZAHL: ReadonlySet<string> = new Set(["bi2-binaer-schreiben", "bi4-schalter-noetig", "hx3-rechenfehler"]);

// ---------------------------------------------------------------- Anzeigen

export function KodierbildView({ node }: { node: { bild: Anzeige; klein?: boolean } }) {
  return <div className={"kd-comp kd-knoten" + (node.klein ? " kd-knoten--klein" : "")}><AnzeigeBild anzeige={node.bild} ohneNummern={node.klein} /></div>;
}

function CodeAnzeige({ label, text, klein }: { label: string; text: string; klein?: boolean }) {
  return (
    <div className={`kd-codeanzeige${label === "Zeichen" || label === "Wort" ? " kd-codeanzeige--schrift" : ""}`} data-klein={klein ? "ja" : undefined} role="img" aria-label={`${label}: ${text}`}>
      <span className="kd-codeanzeige__label">{label}</span>
      <strong className="kd-codeanzeige__wert kd-num">{text}</strong>
    </div>
  );
}

/** Die Bühne: was gegeben ist oder das Gerät, mit kurzer Beschriftung darüber */
function Buehne({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <section className="kd-comp kd-aufgabe__buehne" aria-label={label ? label.replace(/:$/, "") : "Bühne"}>
      {label && <p className="kd-aufgabe__buehnelabel">{label}</p>}
      {children}
    </section>
  );
}

/** Drei Zahlen „204, 51, 102“ sind eine Farbe */
function alsRgb(a: Anzeige | undefined): Rgb | undefined {
  const zahlen = a?.art === "text" ? a.text.split(",").map((x) => Number(x.trim())) : [];
  return zahlen.length === 3 && zahlen.every(Number.isFinite) ? (zahlen as unknown as Rgb) : undefined;
}

function buehnenLabel(a: Anzeige): string {
  if (alsRgb(a)) return "Die Farbe:";
  if (a.art === "bits") return "Die Bitreihe:";
  if (a.art === "text" && a.text.trim().startsWith("#")) return "Der Code:";
  if (a.art === "text" && /^[A-ZÄÖÜ]{2,12}$/.test(a.text.trim())) return "Das Wort:";
  return "Gegeben:";
}

export function KodierbuehneView({ node }: { node: { id: string; bilder: readonly Anzeige[] } }) {
  const tipp = useHintLevel();
  const [erstes, ...weitere] = node.bilder;
  if (!erstes) return null;
  const rgb = alsRgb(erstes);
  return (
    <Buehne label={buehnenLabel(erstes)}>
      {rgb ? <Farbfeld rgb={rgb} zeigeZahlen />
        : erstes.art === "bits" ? <SchalterReihe bits={erstes.bits} zeigeDezimal={false} zeigeSumme={false} bitsGross reineAnzeige zeigeStellenwerte={node.id === "bi1-bitreihe-auswaehlen" ? tipp > 0 : true} beschriftung="Bitreihe" />
          : erstes.art === "text" && erstes.text.trim().startsWith("#") ? <CodeAnzeige label="Hex-Code" text={erstes.text} />
            : <AnzeigeBild anzeige={erstes} />}
      {weitere.map((a, i) => <AnzeigeBild key={i} anzeige={a} />)}
    </Buehne>
  );
}

function Tafel({ art, offen }: { art: TafelArt; offen?: boolean }) {
  // Winkertafel (26 Figuren) ist auf dem Handy sehr lang: dort zum Aufklappen statt immer offen
  const schmal = useSchmal(560);
  const inhalt =
    art === "morse" ? <MorseTafel kompakt={offen} /> : art === "winker" ? <WinkerTafel klein={offen} /> : art === "braille" ? <BrailleTafel /> : art === "hex" ? <HexTafel /> : art === "freimaurer" ? <FreimaurerTafel /> : <ZeichenTafel art={art} />;
  if (offen && !(art === "winker" && schmal))
    return (
      <div className="kd-tafel-block">
        <p className="kd-tafel-block__titel">{TAFEL_TITEL[art]}</p>
        {inhalt}
      </div>
    );
  return (
    <details className="kd-tafel-auf">
      <summary data-keep-enter>Tafel ansehen</summary>
      <div>{inhalt}</div>
    </details>
  );
}

export function KodierhilfeView({ node }: { node: { tafel?: TafelArt; offen?: boolean; tabelle?: { anzeige: Anzeige; text: string }[]; text?: string } }) {
  return (
    <div className="kd-comp kd-knoten-hilfe">
      {node.text && <HilfeText text={node.text} />}
      {node.tabelle && (
        <div className="kd-tafel-block">
          <p className="kd-tafel-block__titel">Zeichentafel</p>
          <EigeneTafel tabelle={node.tabelle} />
        </div>
      )}
      {node.tafel && <Tafel art={node.tafel} offen={node.offen} />}
    </div>
  );
}

export function KodierwegView({ node }: { node: { aufgabe: Aufgabe } }) {
  return <Loesungsweg aufgabe={node.aufgabe} />;
}

// ---------------------------------------------------------------- Eingabe

interface FeldProps<A> {
  a: A;
  e: Eingaben;
  setze: (e: Eingaben) => void;
  /** nichts mehr zu ändern (geprüft und fertig, Lösung gezeigt, Rückschau) */
  fest: boolean;
  /** fertig und richtig: die Anzeige darf das Ergebnis zeigen (gemischte Farbe, Ziel) */
  geloest: boolean;
  /** gerade geprüft und noch nicht richtig */
  fehler: boolean;
  /** höchste geöffnete Tippstufe */
  tipp: number;
}

/** Enter in einem Eingabefeld prüft; Knöpfe und der Editor behalten ihr eigenes Enter, das Rechenfeld springt zuerst weiter */
const enterPrueft = (submit: (() => void) | undefined) => (event: KeyboardEvent<HTMLElement>) => {
  if (event.key !== "Enter" || event.defaultPrevented || !submit) return;
  if (!(event.target instanceof HTMLInputElement)) return;
  event.preventDefault();
  submit();
};

export function KodierfeldView({ node }: { node: { feld: KodierLuecke } }) {
  const gap = node.feld;
  const a = gap.aufgabe;
  const view = useGap<KodierEingabe>(gap, { kind: "kodier", e: richtigeAntwort(a) });
  const tipp = useHintLevel();
  const eigene = view.input.e;
  // „Lösung zeigen“: das Feld zeigt die richtige Antwort, die eigene steht als Satz darüber. Das eigene Programm und die
  // eigene Fehlerstelle bleiben stehen, dort zeigt der Lösungsweg darunter, wie es richtig geht.
  const zeigtLoesung = view.mode === "solution" && !view.ownCorrect && a.format !== "P" && a.format !== "F";
  const deine = zeigtLoesung ? antwortText(a, eigene) : "";
  const props = {
    e: zeigtLoesung ? richtigeAntwort(a) : eigene,
    setze: (e: Eingaben) => { view.activate(); view.set({ kind: "kodier", e }); },
    fest: !view.editable,
    geloest: view.mode === "done" || view.mode === "solution",
    fehler: view.mark === "error",
    tipp,
  };
  return (
    <div key={`${a.id}-${a.seed}`} className="kd-comp kd-feldrahmen" data-gap={view.index >= 0 && !view.frozen ? view.index : undefined} data-format={a.format} data-keep-enter onKeyDown={enterPrueft(view.editable ? view.submit : undefined)}>
      {deine && <p className="ct-note">Deine Antwort: <s>{deine}</s></p>}
      {a.format === "E" ? <Geraet a={a} {...props} />
        : a.format === "T" ? <Tippen a={a} {...props} />
          : a.format === "F" ? <FehlerFinden a={a} {...props} />
            : a.format === "R" ? <Rechenweg a={a} {...props} />
              : a.format === "B" ? <Lueckentext a={a} {...props} />
                : a.format === "K" ? <Tabelle a={a} {...props} />
                  : (
                    <Suspense fallback={<p className="kd-klein" role="status">Programmierfeld lädt …</p>}>
                      <KodierProgramm aufgabe={a} code={eigene.programm ?? a.starter} onCode={(programm) => props.setze({ programm })} gesperrt={props.fest} geloest={view.mode === "done"} />
                      {view.mode === "done" && a.welt !== "werkstatt" && <Denkfrage seed={a.seed} />}
                    </Suspense>
                  )}
    </div>
  );
}

function Geraet(props: FeldProps<AufgabeE>) {
  const { a, setze, fest, geloest, fehler, tipp } = props;
  const [fokusPixel, setFokusPixel] = useState<number | null>(null);
  if (a.zielPaare || a.zielZellen || a.zielCodes) return <Mehrzeichen {...props} />;
  const e = { ...startEingabe(a), ...props.e };
  switch (a.geraet) {
    case "lampen":
      return <Buehne><Lampen lampen={e.lampen!} onChange={fest ? undefined : (lampen) => setze({ lampen })} /></Buehne>;
    case "farbe":
      return (
        <Buehne>
          {a.zielText && <CodeAnzeige label="Hex-Code" text={a.zielText} />}
          <Farbmischer
            wert={e.farbe as unknown as Rgb}
            zeigeHex={!!a.zielText}
            ziel={a.zielText ? (geloest ? a.zielRgb : undefined) : a.zielRgb}
            zeigeZielZahlen={!a.zielVerdeckt}
            onChange={fest ? undefined : (farbe) => setze({ farbe: [...farbe] })}
          />
        </Buehne>
      );
    case "morse":
      return (
        <Buehne>
          <CodeAnzeige label="Wort" text={a.wort ?? ""} />
          {fest ? <MorseAnzeige code={e.morse ?? ""} beschriftung="Morsezeichen" /> : <MorseEingabe wert={e.morse ?? ""} onChange={(morse) => setze({ morse })} />}
        </Buehne>
      );
    case "braille":
      return (
        <Buehne>
          <CodeAnzeige label={a.zielText ? (a.zielLabel ?? "Ziel") : "Zeichen"} text={a.zielText ?? a.buchstabe ?? ""} />
          <BrailleZelle punkte={e.punkte as unknown as BraillePunkte} zeigeNummern={!a.ohneNummern} breite={150} onChange={fest ? undefined : (punkte) => setze({ punkte: [...punkte] })} />
        </Buehne>
      );
    case "winker": {
      const paar = e.paar as unknown as Winkerpaar;
      return <WinkerFeld paar={paar} zeichen={a.buchstabe} onLinks={fest ? undefined : (w) => setze({ paar: [w, paar[1]] })} onRechts={fest ? undefined : (w) => setze({ paar: [paar[0], w] })} />;
    }
    case "raster": {
      const r = a.raster;
      if (!r) return null;
      const bpp = r.bitProPixel;
      // Mit dem zweiten Tipp (und nach dem Lösen) zeigt der Bit-Strom die Zeilen und bei zwei Bit die Zweierblöcke
      const zeilenAnsicht = tipp >= 2 || a.zeigeBitStrom === "zeilen";
      return (
        <Buehne label="Die Bitfolge:">
          {a.breiteGenannt && <CodeAnzeige label="Breite" text={`${r.breite} Pixel`} klein />}
          {a.bitfolge && (
            <BitStrom bits={a.bitfolge} bitProPixel={bpp} gruppe={zeilenAnsicht ? (bpp === 2 ? 2 : undefined) : r.breite * bpp} trennerNach={zeilenAnsicht ? r.breite * bpp : undefined} aktiv={fokusPixel} />
          )}
          <Pixelraster
            breite={r.breite} hoehe={r.hoehe} bitProPixel={bpp} pixel={e.pixel!} nummern beschriftung="Zeichenfläche"
            markiertZeilen={fehler || geloest ? falscheZeilen(r, e.pixel!) : []}
            onFokus={setFokusPixel}
            onChange={fest ? undefined : (pixel) => setze({ pixel })}
          />
        </Buehne>
      );
    }
    default: {
      const zielText = a.zielBits ?? a.zielText;
      const mitZahl = a.zahlAbfrage && e.schalterZahl !== undefined ? { schalterZahl: e.schalterZahl } : {};
      return (
        <Buehne>
          {zielText && <CodeAnzeige label={a.anzeige === "viererbloecke" ? "Hex-Byte" : a.zielText ? "Ziel" : "Zielmuster"} text={zielText} />}
          {a.anzeige === "viererbloecke" ? (
            <HexBloecke wert={bitsZuZahl(e.bits!)} zeigeDezimal zeigeZiffer={tipp >= 3} onChange={fest ? undefined : (neu) => setze({ bits: bitsListe(neu, 8), ...mitZahl })} />
          ) : (
            <SchalterReihe
              bits={e.bits!}
              onChange={fest ? undefined : (bits) => setze({ bits, ...mitZahl })}
              ziel={zielText || a.zielNichtZeigen ? undefined : a.ziel}
              zielGross={!zielText && !a.zielNichtZeigen}
              bitsGross
              zeigeDezimal={false}
              zeigeAbstand={false}
              zeigeSumme={a.id === "bi2-schalter-einstellen" && tipp >= 2}
              zeigeStellenwerte={a.id === "bi1-bitmuster-einstellen" ? tipp > 0 : true}
              beschriftung="Schalterreihe"
            />
          )}
          {a.zahlAbfrage && (
            <label className="kd-ergebnis kd-ergebnis--schalter">
              <span>Dezimalzahl</span>
              <input
                className="kd-feld kd-num" inputMode="numeric" autoComplete="off" aria-label="Dezimalzahl" value={e.schalterZahl ?? ""} disabled={fest}
                onChange={(ev) => setze({ ...(props.e.bits ? { bits: props.e.bits } : {}), schalterZahl: ev.target.value.replace(/[^0-9]/g, "").slice(0, 3) })}
              />
            </label>
          )}
        </Buehne>
      );
    }
  }
}

/** Ein Wort Zeichen für Zeichen einstellen: oben die Zeichenleiste, darunter das Gerät für das aktuelle Zeichen */
function Mehrzeichen({ a, e, setze, fest }: FeldProps<AufgabeE>) {
  const [akt, setAkt] = useState(0);
  const namen = zeichenNamen(a);
  const folge = e.folge ?? Array.from({ length: zeichenAnzahl(a) }, () => { const leer = leereEingabe(a); return typeof leer === "string" ? leer : [...leer]; });
  const gesetzt = e.gesetzt ?? folge.map(() => !!e.folge);
  const setzeZeichen = (neu: string | number[]) => setze({ folge: folge.map((z, i) => (i === akt ? neu : z)), gesetzt: gesetzt.map((b, i) => b || i === akt) });
  const leiste = <ZeichenLeiste namen={namen} aktuell={akt} gesetzt={gesetzt} richtig={fest && e.folge ? namen.map((_, i) => zeichenStimmt(a, folge, i)) : undefined} onWaehle={setAkt} />;
  if (a.zielCodes) {
    const code = typeof folge[akt] === "string" ? (folge[akt] as string) : "";
    const weiter = { onClick: () => setAkt(Math.min(akt + 1, namen.length - 1)), disabled: akt >= namen.length - 1 };
    return (
      <div className="kd-morse-satz">
        {leiste}
        {fest ? <MorseAnzeige code={folge.filter((z) => typeof z === "string" && z.length > 0).join(" ")} beschriftung="Nachricht" />
          : a.zielCodes[akt] === "/" ? <WortgrenzeFeld gesetzt={code === "/"} onSetze={(an) => setzeZeichen(an ? "/" : "")} weiter={weiter} />
            : <MorseEingabe wert={code === "/" ? "" : code} onChange={setzeZeichen} maxLaenge={6} weiter={weiter} />}
      </div>
    );
  }
  if (a.zielZellen) {
    return (
      <>
        {leiste}
        <BrailleZelle punkte={folge[akt] as unknown as BraillePunkte} zeigeNummern breite={150} maxBreite="60vw" beschriftung={`Zelle ${akt + 1}, ${namen[akt]}`} onChange={fest ? undefined : (neu) => setzeZeichen([...neu])} />
      </>
    );
  }
  const paar = folge[akt] as unknown as Winkerpaar;
  return (
    <>
      {leiste}
      <WinkerFeld paar={paar} onLinks={fest ? undefined : (w) => setzeZeichen([w, paar[1]])} onRechts={fest ? undefined : (w) => setzeZeichen([paar[0], w])} />
    </>
  );
}

/** So viele Zeichen darf das Eingabefeld annehmen: reichlich mehr als die Lösung (Morse-Wörter haben über 20 Zeichen). */
const maxLaenge = (erwartet: readonly string[]): number => Math.max(40, ...erwartet.map((x) => x.length + 20));

/** Ein Platzhalter-Beispiel darf nie die Lösung der Aufgabe sein; dann steht nur die Art der Eingabe da. */
function platzhalterOhneLoesung(platzhalter: string, erwartet: readonly string[]): string {
  const beispiel = platzhalter.replace(/^z\.\s*B\.\s*/i, "").replace(/\s+/g, "").toUpperCase();
  return beispiel && erwartet.some((x) => x.replace(/\s+/g, "").toUpperCase() === beispiel) ? "Antwort tippen" : platzhalter;
}

function tippenLabel(a: AufgabeT): string | undefined {
  const [erstes] = a.reiz;
  if (erstes?.art === "bits") return a.reiz.length > 1 ? undefined : "Die Bitreihe:";
  if (erstes?.art === "raster") return "Das Bild:";
  if (a.id === "hx1-bits-nach-hex") return "Die Bitreihe:";
  if (a.id === "hx2-hex-schreiben") return "Die Zahl:";
  if (a.eingabe.art === "rgb") return "Der Farbcode:";
  return a.reiz.length === 1 && erstes?.art === "text" && a.tafel === "hex" ? "Das Byte:" : "Gegeben:";
}

function TippenReiz({ a, geloest, tipp }: { a: AufgabeT; geloest: boolean; tipp: number }) {
  const [erstes] = a.reiz;
  if (erstes?.art === "bits") {
    const paar = a.reiz.length > 1;
    const bloecke = a.reiz.map((r, i) => r.art !== "bits" ? null : (
      <div key={i} className={`kd-bitreihe-block${paar ? " kd-bitreihe-block--paar" : ""}`}>
        {paar && <p className="kd-klein kd-bitreihe-block__label">{i === 0 ? "Vorher" : "Nachher"}</p>}
        <SchalterReihe bits={r.bits} zeigeDezimal={false} zeigeSumme={false} bitsGross reineAnzeige zeigeStellenwerte={a.id === "bi1-bitreihe-lesen" ? tipp > 0 : true} beschriftung={paar ? (i === 0 ? "Bitreihe vorher" : "Bitreihe nachher") : "Bitreihe"} />
      </div>
    ));
    if (!paar) return <>{bloecke}</>;
    // Vorher und Nachher stehen in einem gemeinsamen Block, so breit wie die längste Kette
    return (
      <div className="kd-bitreihe-paar">
        <div className="kd-bitreihe-paar__innen" style={{ "--kd-n": Math.max(...a.reiz.map((x) => (x.art === "bits" ? x.bits.length : 0))) } as CSSProperties}>{bloecke}</div>
      </div>
    );
  }
  if (a.reiz.length === 1 && erstes?.art === "text" && a.tafel === "hex") {
    if (a.eingabe.art !== "rgb") return <CodeAnzeige label={a.id === "hx2-hex-schreiben" ? "Dezimalzahl" : a.id === "hx1-bits-nach-hex" ? "Acht Bit" : "Hex-Byte"} text={erstes.text} />;
    const w = erstes.text.replace("#", "");
    const rgb = [0, 2, 4].map((i) => parseInt(w.slice(i, i + 2), 16)) as unknown as Rgb;
    return (
      <>
        <CodeAnzeige label="Hex-Farbe" text={erstes.text} />
        {geloest && rgb.every((n) => Number.isFinite(n)) && <Farbfeld rgb={rgb} name="So sieht die Farbe aus" zeigeZahlen={false} />}
      </>
    );
  }
  return <>{a.reiz.map((r, i) => GROSSE_ZAHL.has(a.id) ? <span key={i} className="kd-buehne-zahl"><AnzeigeBild anzeige={r} /></span> : <AnzeigeBild key={i} anzeige={r} />)}</>;
}

function Tippen({ a, e, setze, fest, geloest, tipp }: FeldProps<AufgabeT>) {
  const text = e.text ?? "";
  const neu = (t: string) => setze({ text: t });
  const ein = a.eingabe;
  return (
    <>
      <Buehne label={tippenLabel(a)}><TippenReiz a={a} geloest={geloest} tipp={tipp} /></Buehne>
      {ein.art === "bitzeilen" ? <BitZeilen zeilen={ein.zeilen ?? 1} breite={ein.breite ?? 1} bitProPixel={ein.bitProPixel ?? 1} wert={text} onChange={neu} gesperrt={fest} />
        : ein.art === "rgb" ? <RgbEingabe wert={text} onChange={neu} gesperrt={fest} />
          : ein.art === "morse" ? (fest ? <MorseAnzeige code={text.trim()} beschriftung="Morsezeichen" /> : <MorseEingabe wert={text} onChange={neu} maxLaenge={maxLaenge(a.erwartet)} />)
            : (
              <label className="kd-eingabe">
                <span>{ein.label}</span>
                <input
                  className="kd-feld" value={text} disabled={fest} placeholder={platzhalterOhneLoesung(ein.platzhalter, a.erwartet)}
                  inputMode={ein.art === "zahl" || ein.art === "bits" ? "numeric" : undefined}
                  autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false}
                  onChange={(ev) => neu(ev.target.value.slice(0, maxLaenge(a.erwartet)))}
                />
              </label>
            )}
    </>
  );
}

function FehlerFinden({ a, e, setze, fest, geloest }: FeldProps<AufgabeF>) {
  const waehle = (zeile: number) => setze({ zeile });
  const aufloesung = geloest ? { fehlerIndex: a.fehlerIndex } : undefined;
  if (a.art !== "sequenz") {
    return (
      <Buehne label="Die Rechnung:">
        <RechenFeld zahl={a.zahl!} basis={a.basis!} modus="anzeige" zeigeKopf={false} zeilen={a.zeilen!} ergebnis={a.ergebnis} markierbar gewaehlt={e.zeile} onWaehle={waehle} gesperrt={fest} aufloesung={aufloesung} />
      </Buehne>
    );
  }
  // Morse: Gruppen als Punkte und Striche mit dem gemeinten Buchstaben darüber, beim Lesefehler die Gruppe über dem Buchstaben
  const morseFehler = a.fehlerCode === "morsezeichen-falsch";
  const morseLese = a.fehlerCode === "lesezeichen-falsch" && a.reiz?.art === "morse";
  const kopf = a.winker ? a.richtig
    : morseFehler ? (a.richtig ?? []).map((c) => BUCHSTABEN.find((b) => MORSE[b] === c) ?? "")
      : a.fehlerCode === "bildzeile-falsch" ? (a.tokens ?? []).map((_, i) => `Zeile ${i + 1}`) : undefined;
  return (
    <Buehne label="Gegeben:">
      {a.reiz && !morseFehler && !morseLese && (GROSSE_ZAHL.has(a.id) ? <span className="kd-buehne-zahl"><AnzeigeBild anzeige={a.reiz} /></span> : <AnzeigeBild anzeige={a.reiz} />)}
      <SequenzFeld
        tokens={a.tokens ?? []} punkte={a.punkte} winker={a.winker} oben={a.oben} untereinander={a.id === "hx3-rechenfehler"} morseTokens={morseFehler} kopf={kopf}
        morseUeber={morseLese && a.reiz?.art === "morse" ? a.reiz.code.split(" ") : undefined}
        gewaehlt={e.zeile} onWaehle={waehle} gesperrt={fest} aufloesung={aufloesung}
      />
    </Buehne>
  );
}

const KANAELE = ["Rot", "Grün", "Blau"] as const;
/** unberührtes Rechenfeld: meldet beim Aufbau seinen leeren Stand, das ist noch keine Eingabe */
const unberuehrt = (s: RechenStand) => s.ergebnis === "" && s.zeilen.length <= 1 && s.zeilen.every((z) => !z.rest && (!z.quotient || z.quotient === "0"));

function Rechenweg({ a, e, setze, fest, geloest, fehler, tipp }: FeldProps<AufgabeR>) {
  // Die Rechenfelder melden sich auch aus Effekten: immer mit dem neuesten Stand zusammensetzen
  const stand = useRef(e);
  useEffect(() => { stand.current = e; });
  const melde = (neu: Eingaben) => {
    if (fest || JSON.stringify({ ...stand.current, ...neu }) === JSON.stringify(stand.current)) return;
    stand.current = { ...stand.current, ...neu };
    setze(stand.current);
  };
  if (a.art === "stellen") {
    return (
      <Buehne>
        {a.rgb && <CodeAnzeige label="Farbcode" text={`#${a.rgb.map((w) => zuBasis(w, 16, 2)).join("")}`} />}
        <StellenFeld
          zahl={a.zahl ?? 0} basis={a.basis === 16 ? 16 : 2} stellen={a.stellen ?? 8} modus={a.modus ?? "lesen"}
          werte={e.stellenWerte ?? []} onChange={(stellenWerte) => melde({ stellenWerte })}
          summe={a.summe ? { wert: e.stellenSumme ?? "", onChange: (stellenSumme) => melde({ stellenSumme }) } : undefined}
          gesperrt={fest}
        />
        {a.rgb && geloest && <Farbfeld rgb={a.rgb as unknown as Rgb} name="So sieht die Farbe aus" zeigeZahlen={false} />}
      </Buehne>
    );
  }
  if (a.art === "farben") {
    const rgb = a.rgb ?? [0, 0, 0];
    const staende = e.farbRechen ?? [];
    const alle = staende.length === 3 && staende.every((r) => r?.zeilenFertig);
    return (
      <>
        <Buehne>
          <div className="kd-farben-rechen">
            {KANAELE.map((name, i) => (
              <div key={name}>
                <h4>{name}: {rgb[i]}</h4>
                {fest && !staende[i]?.zeilen ? <RechenFeld zahl={rgb[i]} basis={16} modus="anzeige" /> : (
                  <RechenFeld
                    zahl={rgb[i]} basis={16} modus="eingabe" huelle="voll" mitErgebnis={false} start={staende[i] as RechenStand | undefined} gesperrt={fest}
                    onChange={(s) => {
                      const alt = stand.current.farbRechen;
                      if (!alt && unberuehrt(s)) return;
                      melde({ farbRechen: [0, 1, 2].map((k) => (k === i ? s : alt?.[k] ?? { zeilen: [], ergebnis: "", zeilenFertig: false })) });
                    }}
                  />
                )}
              </div>
            ))}
          </div>
        </Buehne>
        {alle && (
          <label className="kd-ergebnis">
            <span>Hex-Code</span>
            <input
              className="kd-feld kd-feld--breit kd-num" autoComplete="off" autoCapitalize="characters" aria-label="Hex-Code" value={e.farbErgebnis ?? ""} disabled={fest}
              onChange={(ev) => melde({ farbErgebnis: ev.target.value.toUpperCase().replace(/[^#0-9A-F]/g, "").slice(0, 7) })}
            />
          </label>
        )}
        {geloest && <Farbfeld rgb={rgb as unknown as Rgb} name="Das ist deine Farbe" zeigeZahlen={false} zeigeHex gross />}
      </>
    );
  }
  // ohne gespeicherte Zeilen (Musterlösung, ältere Protokolle) die fertige Rechnung mit dem eingegebenen Ergebnis
  if (fest && !e.rechen?.zeilen) {
    return (
      <Buehne>
        <RechenFeld zahl={a.zahl!} basis={a.basis!} modus="anzeige" />
        {e.rechen?.ergebnis && <p className="kd-ergebnis"><span>Ergebnis</span> <strong className="kd-num">{e.rechen.ergebnis}</strong></p>}
      </Buehne>
    );
  }
  return (
    <Buehne>
      <RechenFeld
        zahl={a.zahl!} basis={a.basis!} modus="eingabe" huelle={a.huelle} quotientSteller={a.quotientModus === "stellen"} start={e.rechen as RechenStand | undefined}
        restKette={fest ? false : fehler || tipp >= 3 ? "reihenfolge" : false}
        onChange={(rechen) => { if (stand.current.rechen || !unberuehrt(rechen)) melde({ rechen }); }}
        gesperrt={fest}
      />
    </Buehne>
  );
}

function Lueckentext({ a, e, setze, fest, geloest, fehler, tipp }: FeldProps<AufgabeB>) {
  const alsReihe = a.buehne.art === "bits" && (a.id === "bi4-verdoppeln-luecken" || a.id === "bi4-zahlenbereich");
  const woerter = e.luecken ?? [];
  return (
    <>
      <Buehne label={alsReihe ? "Die Schalter:" : a.id === "bk3-bildgroesse-luecken" ? "Das Bild:" : undefined}>
        {a.id === "kodier-luecken-hex-zwei-stellen" && a.buehne.art === "text" ? (
          // zwei Viererblöcke mit den Stellenwerten 8 4 2 1 als Stütze; die Hex-Ziffern darunter sind die gesuchte Antwort
          <HexBloecke wert={parseInt(a.buehne.text.replace(/\s+/g, ""), 2)} zeigeZiffer={false} zeigeDezimal={tipp >= 2} />
        ) : a.id === "kodier-luecken-grauton" && a.buehne.art === "farbe" ? (
          // die Unterschrift darf das Lösungswort („Grauton“) nicht verraten; die Zahlen stehen schon im Text
          <Farbfeld rgb={a.buehne.rgb} name="Die Farbe" zeigeZahlen={false} gross />
        ) : alsReihe && a.buehne.art === "bits" ? (
          <SchalterReihe bits={a.buehne.bits} zeigeDezimal={false} zeigeSumme={false} zeigeStellenwerte={false} bitsGross reineAnzeige beschriftung="Die Schalter" />
        ) : <AnzeigeBild anzeige={a.buehne} />}
      </Buehne>
      <Luecken teile={a.teile} wortliste={a.wortliste} antworten={woerter} onChange={(luecken) => setze({ luecken })} gesperrt={fest} ergebnis={(fehler || geloest) && woerter.length ? luckenErgebnis(a, woerter) : undefined} />
    </>
  );
}

function Tabelle({ a, e, setze, fest, geloest, fehler }: FeldProps<AufgabeK>) {
  const zellen = e.zellen ?? {};
  // Die falschen Zellen bleiben markiert, bis man sie ändert
  const geprueft = useRef<Record<string, string> | null>(null);
  if (fehler) geprueft.current = zellen;
  const vorher = geprueft.current;
  const ergebnis = geloest || fehler ? zellenErgebnis(a, zellen) : null;
  const altes = !ergebnis && vorher ? zellenErgebnis(a, vorher) : null;
  const falsch = ergebnis ? Object.keys(ergebnis).filter((k) => !ergebnis[k]) : altes ? Object.keys(altes).filter((k) => !altes[k] && zellen[k] === vorher![k]) : [];
  return (
    <TabellenEingabe
      kopf={a.kopf} zeilen={a.zeilen} werte={zellen} unterschrift={a.unterschrift} gesperrt={fest} falsch={falsch}
      richtig={geloest && ergebnis ? Object.keys(ergebnis).filter((k) => ergebnis[k]) : undefined}
      onChange={(neu) => setze({ zellen: neu })}
    />
  );
}
