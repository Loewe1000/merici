import { Check } from "lucide-react";
import type { Aufgabe } from "../../../content/kodier/aufgaben";
import { BRAILLE, BUCHSTABEN, MORSE, WINKER, punktNummern } from "../../../content/kodier/codes";
import { divisionsZeilen, restZiffern, zuBasis } from "../../../content/kodier/zahlen";
import BrailleZelle from "./BrailleZelle";
import AnzeigeBild from "./Anzeige";
import { Farbfeld, RgbBalken, type Rgb } from "./Farbe";
import { MorseAnzeige } from "./Morse";
import WinkerFigur from "./WinkerFigur";
import { istMehrzeichen, mehrzeichenZiele } from "../../../content/kodier/mehrzeichen";
import { codeLoesung } from "./CodeLoesung";
import { RasterLoesung } from "./Pixelraster";
import Lampen from "./Lampen";
import { lampenSoll, lampenText } from "../../../content/kodier/lampenHilfe";
import { istEingabeZelle } from "../../../content/kodier/pruefen";
import TabelleAnzeige from "./TabelleAnzeige";
import "./kodier.css";

/**
 * Der gelöste Weg als kurze, sichtbare Schritte statt als langer Text: Stellenwerttafel, Restekette, Paare, Probe.
 * Das passt zu den Lösungen im Stil von Merici Mathe: erst das Ergebnis, darunter der Weg in Bild und Formel.
 * Der ausführliche Satz aus den Aufgabendaten bleibt für Screenreader erhalten.
 */
export default function Loesungsweg({ aufgabe }: { aufgabe: Aufgabe }) {
  // Im gemeinsamen Aufgabenformat stehen Überschrift und Erklärung schon im Lösungsweg des Schritts: nur das Bild
  if (!aufgabe.erklaerung) return <div className="kd-comp kd-loesung kd-loesung--bild">{weg(aufgabe)}</div>;
  return (
    <section className="kd-loesung" aria-label="So geht es">
      <p className="kd-loesung__kopf">
        <Check size={18} aria-hidden="true" /> So geht es
      </p>
      {weg(aufgabe)}
      <p className="kd-loesung__satz">{aufgabe.erklaerung}</p>
    </section>
  );
}

function weg(aufgabe: Aufgabe) {
  const decodiert = codeLoesung(aufgabe);
  if (decodiert) return decodiert;
  switch (aufgabe.format) {
    case "Z": {
      return (
        <ul className="kd-loesung__paare">
          {aufgabe.links.map((k) => {
            const ziel = aufgabe.rechts.find((r) => r.id === aufgabe.loesung[k.id]);
            return (
              <li key={k.id}>
                <AnzeigeBild anzeige={k.anzeige} klein />
                <span aria-hidden="true">→</span>
                {ziel && <AnzeigeBild anzeige={ziel.anzeige} klein />}
              </li>
            );
          })}
        </ul>
      );
    }
    case "E": {
      if (istMehrzeichen(aufgabe)) {
        // Mehrzeichen-Einstellen: jedes Zeichen mit seinem Ziel, in der Reihenfolge des Wortes
        const ziele = mehrzeichenZiele(aufgabe);
        return (
          <>
            <div className="kd-loesung__wort">
              {ziele.map((z, i) => (
                <figure key={i}>
                  {z.paar && <WinkerFigur links={z.paar[0]} rechts={z.paar[1]} breite={72} schlicht />}
                  {z.zelle && <BrailleZelle punkte={z.zelle} breite={56} />}
                  {z.code !== undefined && <MorseAnzeige code={z.code} />}
                  <figcaption>
                    {i + 1}: {z.name}
                  </figcaption>
                </figure>
              ))}
            </div>
            {aufgabe.zielCodes && <p className="kd-loesung__fazit">Code: <strong>{aufgabe.zielCodes.join(" ")}</strong></p>}
          </>
        );
      }
      if (aufgabe.geraet === "raster" && aufgabe.raster) return <RasterLoesung raster={aufgabe.raster} />;
      if (aufgabe.geraet === "lampen" && aufgabe.zielRgb) {
        const soll = lampenSoll(aufgabe);
        return (
          <>
            <Lampen lampen={soll} />
            <p className="kd-loesung__fazit">{lampenText(soll)}</p>
          </>
        );
      }
      if (aufgabe.geraet === "farbe" && aufgabe.zielRgb) {
        return (
          <>
            <div className="kd-loesung__farbe">
              <Farbfeld rgb={aufgabe.zielRgb} name={aufgabe.zielName} gross />
              <RgbBalken rgb={aufgabe.zielRgb} />
            </div>
          </>
        );
      }
      if (aufgabe.geraet === "morse" && aufgabe.wort && aufgabe.zielCode) {
        return (
          <>
            <div className="kd-loesung__zeile">
              <strong>{aufgabe.wort}</strong>
              <span aria-hidden="true">→</span>
              <MorseAnzeige code={aufgabe.zielCode} />
            </div>
            <p className="kd-loesung__fazit">Code: <strong>{aufgabe.zielCode}</strong></p>
          </>
        );
      }
      if (aufgabe.geraet === "braille" && aufgabe.buchstabe && aufgabe.zielPunkte) {
        return (
          <div className="kd-loesung__wort">
            <figure>
              <BrailleZelle punkte={aufgabe.zielPunkte} breite={64} />
              <figcaption>{aufgabe.buchstabe}</figcaption>
            </figure>
            {aufgabe.bitfolge && (
              <figure>
                <AnzeigeBild
                  anzeige={{ art: "raster", raster: { breite: 2, hoehe: 3, bitProPixel: 1, pixel: [...aufgabe.zielPunkte] }, bits: "im-pixel" }}
                  klein
                />
                <figcaption>{aufgabe.bitfolge}</figcaption>
              </figure>
            )}
          </div>
        );
      }
      if (aufgabe.geraet === "winker" && aufgabe.buchstabe && aufgabe.zielPaar) {
        return (
          <div className="kd-loesung__wort">
            <figure>
              <WinkerFigur links={aufgabe.zielPaar[0]} rechts={aufgabe.zielPaar[1]} breite={90} schlicht />
              <figcaption>{aufgabe.buchstabe}</figcaption>
            </figure>
          </div>
        );
      }
      const bin = aufgabe.zielBits ?? zuBasis(aufgabe.ziel ?? 0, 2, aufgabe.stellen ?? 8);
      return <Stellentafel bin={bin} ziel={aufgabe.zielText} />;
    }
    case "T": {
      const antwort = aufgabe.erwartet[0] ?? "";
      const art = aufgabe.reiz[0]?.art;
      if ((art === "winker" || art === "morse" || art === "braille") && zeichenweise(aufgabe, antwort)) {
        return (
          <>
            <div className="kd-loesung__wort">
              {[...antwort].map((z, i) => (
                <figure key={`${z}-${i}`}>
                  {z === " " ? (
                    <span className="kd-klein" aria-hidden="true">␣</span>
                  ) : art === "winker" ? (
                    <WinkerFigur links={WINKER[z][0]} rechts={WINKER[z][1]} breite={64} schlicht />
                  ) : art === "morse" ? (
                    <MorseAnzeige code={MORSE[z]} klein />
                  ) : (
                    <BrailleZelle punkte={BRAILLE[z]} breite={44} />
                  )}
                  <figcaption>{z === " " ? "Pause" : z}</figcaption>
                </figure>
              ))}
            </div>
            <p className="kd-loesung__fazit">
              Gelesen: <strong>{antwort}</strong>
            </p>
          </>
        );
      }
      const tafel = bitsTafel(aufgabe.reiz.length === 1 ? aufgabe.reiz[0] : undefined, antwort);
      if (tafel) return tafel;
      const rasterReiz = aufgabe.reiz[0];
      if (rasterReiz?.art === "raster" && aufgabe.eingabe.art === "bitzeilen") return <RasterLoesung raster={rasterReiz.raster} />;
      const istBitByte = /^[01]{8}$/.test(antwort.replace(/\s+/g, ""));
      const bitsAntwort = istBitByte ? antwort.replace(/(.{4})(?=.)/g, "$1 ") : antwort;
      const istMorse = aufgabe.tafel === "morse" && /^[.\-/ ]+$/.test(antwort);
      return (
        <>
          <div className="kd-loesung__zeile">
            {aufgabe.reiz.map((a, i) => (
              <AnzeigeBild key={i} anzeige={a} />
            ))}
            <span aria-hidden="true">→</span>
            {istMorse ? <MorseAnzeige code={antwort} /> : <strong className="kd-num">{bitsAntwort}</strong>}
          </div>
          {aufgabe.tafel === "hex" && aufgabe.eingabe.art === "hex" && aufgabe.reiz[0]?.art === "text" && /^[01]{4} ?[01]{4}$/.test(aufgabe.reiz[0].text) && (
            <p className="kd-loesung__probe kd-num">
              {aufgabe.reiz[0].text.replace(/\s+/g, "").slice(0, 4)} = {parseInt(aufgabe.reiz[0].text.replace(/\s+/g, "").slice(0, 4), 2)} = {antwort[0]} und{" "}
              {aufgabe.reiz[0].text.replace(/\s+/g, "").slice(4)} = {parseInt(aufgabe.reiz[0].text.replace(/\s+/g, "").slice(4), 2)} = {antwort[1]}
            </p>
          )}
          {aufgabe.tafel === "hex" && aufgabe.eingabe.art === "zahl" && aufgabe.reiz[0]?.art === "text" && /^[0-9A-F]{2}$/i.test(aufgabe.reiz[0].text) && (
            <p className="kd-loesung__probe kd-num">
              {aufgabe.reiz[0].text[0].toUpperCase()} = {parseInt(aufgabe.reiz[0].text[0], 16)} und {aufgabe.reiz[0].text[1].toUpperCase()} = {parseInt(aufgabe.reiz[0].text[1], 16)}, also{" "}
              {parseInt(aufgabe.reiz[0].text[0], 16)} · 16 + {parseInt(aufgabe.reiz[0].text[1], 16)} = {antwort}
            </p>
          )}
          {istMorse && (
            <p className="kd-loesung__fazit">
              Code: <strong>{antwort}</strong>
            </p>
          )}
        </>
      );
    }
    case "F": {
      if (aufgabe.art === "sequenz") {
        const falsch = aufgabe.tokens?.[aufgabe.fehlerIndex] ?? "";
        const istBild = !Array.isArray(aufgabe.reiz) && aufgabe.reiz?.art === "raster";
        const richtig = aufgabe.richtig?.[aufgabe.fehlerIndex] ?? "";
        if (aufgabe.winker) {
          const soll = WINKER[richtig];
          const gezeigt = aufgabe.winker[aufgabe.fehlerIndex];
          return (
            <div className="kd-loesung__wort">
              <figure data-stand="falsch">
                <WinkerFigur links={gezeigt[0]} rechts={gezeigt[1]} breite={72} schlicht />
                <figcaption>Figur {aufgabe.fehlerIndex + 1}</figcaption>
              </figure>
              <figure data-stand="richtig">
                <WinkerFigur links={soll[0]} rechts={soll[1]} breite={72} schlicht />
                <figcaption>richtig: {richtig}</figcaption>
              </figure>
            </div>
          );
        }
        if (aufgabe.punkte) {
          const buchstabe = BUCHSTABEN.find((z) => punktNummern(BRAILLE[z]).join("") === richtig);
          return (
            <>
              <div className="kd-loesung__wort">
                <figure data-stand="falsch">
                  <BrailleZelle punkte={aufgabe.punkte[aufgabe.fehlerIndex]} breite={44} />
                  <figcaption>Stelle {aufgabe.fehlerIndex + 1}</figcaption>
                </figure>
                <figure data-stand="richtig">
                  <BrailleZelle punkte={BRAILLE[buchstabe ?? "A"]} breite={44} />
                  <figcaption>richtig: {buchstabe}</figcaption>
                </figure>
              </div>
            </>
          );
        }
        return (
          <>
            <div className="kd-loesung__zeile" data-stand="falsch">
              <span className="kd-loesung__marke">{aufgabe.id === "hx3-rechenfehler" ? "Schritt" : istBild ? "Zeile" : "Stelle"} {aufgabe.fehlerIndex + 1}</span>
              <s>{falsch}</s>
            </div>
            <div className="kd-loesung__zeile" data-stand="richtig">
              <span className="kd-loesung__marke">richtig</span>
              <span>{richtig}</span>
            </div>
            {!istBild && (
              <p className="kd-loesung__fazit">
                Richtige Folge: <strong>{aufgabe.richtig?.join(aufgabe.id === "hx3-rechenfehler" ? "  |  " : " ")}</strong>
              </p>
            )}
          </>
        );
      }
      // Fehler im Ergebnis darunter (keine Zeile ist falsch): von unten nach oben gelesen oder der letzte Rest fehlt
      if (aufgabe.fehlerIndex >= (aufgabe.zeilen?.length ?? 0) || !aufgabe.richtigeZeile) {
        const richtig = divisionsZeilen(aufgabe.zahl!, aufgabe.basis!);
        return (
          <>
            <div className="kd-loesung__zeile">
              <span className="kd-loesung__marke">Reste</span>
              <span className="kd-loesung__restkette">
                {[...richtig].reverse().map((z, i) => (
                  <span key={i}>{z.rest}</span>
                ))}
              </span>
              <strong className="kd-num">{restZiffern(richtig)}</strong>
            </div>
            <p className="kd-loesung__fazit">
              Gezeigt wurde <s className="kd-num">{aufgabe.ergebnis}</s>, richtig ist <strong className="kd-num">{restZiffern(richtig)}</strong>.
            </p>
          </>
        );
      }
      const falsch = aufgabe.zeilen![aufgabe.fehlerIndex];
      const richtig = aufgabe.richtigeZeile!;
      return (
        <>
          <div className="kd-loesung__zeile" data-stand="falsch">
            <span className="kd-loesung__marke">Zeile {aufgabe.fehlerIndex + 1}</span>
            <s className="kd-num">
              {falsch.dividend} : {falsch.divisor} = {falsch.quotient} Rest {falsch.rest}
            </s>
          </div>
          <div className="kd-loesung__zeile" data-stand="richtig">
            <span className="kd-loesung__marke">richtig</span>
            <span className="kd-num">
              {richtig.dividend} : {richtig.divisor} = {richtig.quotient} Rest {richtig.rest}
            </span>
          </div>
          <p className="kd-loesung__probe kd-num">
            Probe: {aufgabe.basis} · {richtig.quotient} + {richtig.rest} = {richtig.dividend}
          </p>
          <p className="kd-loesung__fazit">
            Richtig gerechnet: <strong className="kd-num">{restZiffern(divisionsZeilen(aufgabe.zahl!, aufgabe.basis!))}</strong>
          </p>
        </>
      );
    }
    case "O":
      return (
        <ol className="kd-loesung__reihe">
          {aufgabe.loesung.map((id) => {
            const karte = aufgabe.karten.find((k) => k.id === id);
            return <li key={id}>{karte && <AnzeigeBild anzeige={karte.anzeige} klein />}</li>;
          })}
        </ol>
      );
    case "K": {
      // die ausgefüllte Tabelle: Eingabezellen mit der richtigen Antwort, hervorgehoben
      const hervor: [number, number][] = [];
      const zeilen = aufgabe.zeilen.map((zeile, r) =>
        zeile.map((zelle, s) => {
          if (!istEingabeZelle(zelle)) return zelle;
          hervor.push([r, s]);
          return zelle.erwartet[0];
        }),
      );
      return <TabelleAnzeige kopf={aufgabe.kopf} zeilen={zeilen} hervor={hervor} />;
    }
    case "S": {
      if (aufgabe.richtigMehrere) {
        return (
          <ul className="kd-loesung__liste">
            {aufgabe.optionen
              .filter((o) => aufgabe.richtigMehrere!.includes(o.id))
              .map((o) => (
                <li key={o.id}>
                  <Check size={18} aria-hidden="true" />
                  <AnzeigeBild anzeige={o.anzeige} ohneNummern />
                </li>
              ))}
          </ul>
        );
      }
      const richtig = aufgabe.optionen.find((o) => o.id === aufgabe.richtig);
      const zahlen = aufgabe.reiz.art === "text" ? aufgabe.reiz.text.split(",").map((x) => Number(x.trim())) : [];
      const ausReiz = zahlen.length === 3 && zahlen.every(Number.isFinite) ? (zahlen as unknown as Rgb) : undefined;
      const ausFarbe = richtig?.anzeige.art === "farbe" ? richtig.anzeige.rgb : undefined;
      const rgb = ausReiz ?? ausFarbe;
      if (rgb && richtig?.anzeige.art === "farbe") {
        return (
          <>
            <div className="kd-loesung__farbe">
              <Farbfeld rgb={rgb} name={richtig.text} gross />
              <RgbBalken rgb={rgb} />
            </div>
          </>
        );
      }
      const tafel = bitsTafel(aufgabe.reiz, richtig?.text ?? "");
      if (tafel) return tafel;
      const triple = richtig?.anzeige.art === "text" ? richtig.anzeige.text.split(",").map((x) => Number(x.trim())) : [];
      const grau = triple.length === 3 && triple.every(Number.isFinite) && triple[0] === triple[1] && triple[1] === triple[2];
      return (
        <>
          <div className="kd-loesung__zeile">
            <AnzeigeBild anzeige={aufgabe.reiz} />
            <span aria-hidden="true">→</span>
            {richtig && <AnzeigeBild anzeige={richtig.anzeige} />}
          </div>
          {grau && <p className="kd-loesung__probe">Alle drei Werte sind gleich groß: ein Grauton.</p>}
          {richtig?.anzeige.art === "morse" && (
            <p className="kd-loesung__fazit">
              Code: <strong>{richtig.anzeige.code}</strong>
            </p>
          )}
        </>
      );
    }
    case "R": {
      if (aufgabe.art === "stellen") {
        const zahl = aufgabe.zahl ?? 0;
        const stellen = aufgabe.stellen ?? 8;
        if (aufgabe.basis === 16 && aufgabe.modus === "lesen") {
          // Hex nach dezimal: je Ziffer Wert und Beitrag, darunter die Summe (auch der Farbcode, Kanal für Kanal)
          const hex = zuBasis(zahl, 16, 2);
          const ziffern = [Math.floor(zahl / 16) % 16, zahl % 16];
          return (
            <>
              {[0, 1].map((i) => (
                <div key={i} className="kd-loesung__zeile kd-num">
                  <span>
                    {hex[i]} = {ziffern[i]}
                  </span>
                  <span aria-hidden="true">→</span>
                  <span>
                    {ziffern[i]} · {i === 0 ? 16 : 1} = {ziffern[i] * (i === 0 ? 16 : 1)}
                  </span>
                </div>
              ))}
              <div className="kd-loesung__zeile kd-num">
                <span>
                  {ziffern[0] * 16} + {ziffern[1]} = {zahl}
                </span>
              </div>
              <p className="kd-loesung__fazit">
                Summe: <strong className="kd-num">{zahl}</strong>
                {aufgabe.rgb && aufgabe.kanal !== undefined ? ` (${["Rot", "Grün", "Blau"][aufgabe.kanal]})` : ""}
              </p>
              {aufgabe.rgb && (
                <p className="kd-loesung__probe kd-num">
                  #{aufgabe.rgb.map((w) => zuBasis(w, 16, 2)).join("")} = Rot {aufgabe.rgb[0]}, Grün {aufgabe.rgb[1]}, Blau {aufgabe.rgb[2]}
                </p>
              )}
            </>
          );
        }
        if (aufgabe.basis === 16) {
          const hex = zuBasis(zahl, 16, 2);
          const bin = zuBasis(zahl, 2, 8);
          return (
            <>
              <div className="kd-loesung__zeile">
                <strong className="kd-num">{hex}</strong>
                <span aria-hidden="true">→</span>
                <strong className="kd-num">{bin.slice(0, 4)} {bin.slice(4)}</strong>
              </div>
            </>
          );
        }
        const bin = zuBasis(zahl, 2, stellen);
        return <Stellentafel bin={bin} />;
      }
      if (aufgabe.art === "farben") {
        const rgb = aufgabe.rgb ?? [0, 0, 0];
        const hex = `#${rgb.map((w) => zuBasis(w, 16, 2)).join("")}`;
        return (
          <>
            {["Rot", "Grün", "Blau"].map((name, i) => {
              const zeilen = divisionsZeilen(rgb[i], 16);
              return (
                <div key={name} className="kd-loesung__zeile">
                  <span className="kd-loesung__marke">{name}</span>
                  <span className="kd-num">
                    {zeilen.map((z) => `${z.dividend} : 16 = ${z.quotient} Rest ${z.rest}`).join(" · ")} → {zuBasis(rgb[i], 16, 2)}
                  </span>
                </div>
              );
            })}
            <p className="kd-loesung__fazit">
              Hex-Code: <strong className="kd-num">{hex}</strong>
            </p>
          </>
        );
      }
      const zeilen = divisionsZeilen(aufgabe.zahl!, aufgabe.basis!);
      const ergebnis = restZiffern(zeilen);
      return (
        <>
          <ol className="kd-loesung__division">
            {zeilen.map((z, i) => (
              <li key={i} className="kd-num">
                {z.dividend} : {z.divisor} = {z.quotient} <span className="kd-klein">Rest</span> {z.rest}
              </li>
            ))}
          </ol>
          <div className="kd-loesung__zeile">
            <span className="kd-loesung__marke">Reste</span>
            <span className="kd-loesung__restkette">
              {[...zeilen].reverse().map((z, i) => (
                <span key={i}>{z.rest}</span>
              ))}
            </span>
            <strong className="kd-num">{ergebnis}</strong>
          </div>
          <p className="kd-loesung__fazit">
            Ergebnis: <strong className="kd-num">{ergebnis}</strong>
          </p>
        </>
      );
    }
    case "B": {
      return (
        <p className="kd-loesung__lueckentext">
          {aufgabe.teile.map((t, i) =>
            typeof t === "string" ? (
              <span key={i}>{t}</span>
            ) : (
              <strong key={i} className="kd-loesung__luecke">
                {aufgabe.loesung[t.luecke]}
              </strong>
            ),
          )}
        </p>
      );
    }
    case "P": {
      if (aufgabe.welt === "werkstatt") {
        return <pre className="kd-loesung__code">{aufgabe.loesung}</pre>;
      }
      const bin = zuBasis(aufgabe.ziel, 2, aufgabe.stellen);
      const zeilen = divisionsZeilen(aufgabe.ziel, 2);
      return (
        <>
          <ol className="kd-loesung__division">
            {zeilen.map((z, i) => (
              <li key={i} className="kd-num">
                {z.dividend} : {z.divisor} = {z.quotient} <span className="kd-klein">Rest</span> {z.rest}
              </li>
            ))}
          </ol>
          <p className="kd-loesung__fazit">
            Ziel {aufgabe.ziel} = <strong className="kd-num">{bin}</strong>: Bei Rest 1 schaltest du die Stelle ein.
          </p>
          <p className="kd-klein">Ein Beispielprogramm zum Vergleichen:</p>
          <pre className="kd-loesung__code">{aufgabe.loesung}</pre>
        </>
      );
    }
  }
}

/** Stellenwerte über den Bits, eingeschaltete Stellen hervorgehoben, darunter die Summe (bei höchstens einer Eins nur die Zahl) */
function Stellentafel({ bin, ziel }: { bin: string; ziel?: string }) {
  const werte = Array.from({ length: bin.length }, (_, i) => 2 ** (bin.length - 1 - i));
  const aktive = werte.filter((_, i) => bin[i] === "1");
  const summe = aktive.reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="kd-loesung__stellen" role="img" aria-label={`Stellenwerte ${werte.join(", ")}; Binärzahl ${bin}`}>
        <div className="kd-loesung__stellen-reihe kd-klein">{werte.map((w) => <span key={w}>{w}</span>)}</div>
        <div className="kd-loesung__stellen-reihe kd-loesung__bits">
          {[...bin].map((b, i) => (
            <span key={i} data-an={b === "1" ? "ja" : "nein"} data-aktiv={b === "1" ? "ja" : undefined}>
              {b}
            </span>
          ))}
        </div>
      </div>
      {aktive.length > 1 ? (
        <p className="kd-loesung__formel kd-num">{aktive.join(" + ")} = {summe}</p>
      ) : (
        !ziel && <p className="kd-loesung__formel kd-num">Zahl: {summe}</p>
      )}
      {ziel && <p className="kd-loesung__fazit">Ziel: {ziel}</p>}
    </>
  );
}

/** Lässt sich die Antwort Zeichen für Zeichen mit dem Reiz zeigen? (nicht bei Zahlen-Braille mit Zahlzeichen oder einer Morse-Dauer) */
function zeichenweise(aufgabe: Aufgabe & { format: "T" }, antwort: string): boolean {
  const reiz = aufgabe.reiz[0];
  const zeichen = [...antwort];
  if (reiz?.art === "morse") {
    const gruppen = reiz.code.split(" ").filter((g) => g !== "/");
    const buchstaben = zeichen.filter((z) => z !== " ");
    return gruppen.length === buchstaben.length && buchstaben.every((z, i) => MORSE[z] === gruppen[i]);
  }
  const tafel = reiz?.art === "winker" ? WINKER : BRAILLE;
  return zeichen.every((z) => z === " " || z in tafel);
}

/** Eine Bitreihe, die zur Zahl gelesen wird: Stellentafel mit Summe statt „Bitreihe → Zahl“ */
function bitsTafel(reiz: { art: string; bits?: unknown } | undefined, antwort: string) {
  if (reiz?.art !== "bits" || !/^\d+$/.test(antwort)) return null;
  const bin = (reiz.bits as readonly number[]).join("");
  return parseInt(bin, 2) === Number(antwort) ? <Stellentafel bin={bin} /> : null;
}
