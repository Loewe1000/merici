// Bilder der Musik-Aufgaben: Notensystem (auch Akkord und Vorzeichnung), Rhythmuszeile, Taktangabe, Gabel, Klaviatur oder Text (content/musik/aufgaben.ts, Anzeige).
// Die Bausteine kommen aus packages/noten; hier nur Maße und Beschreibung für Bildschirmleser.
import type { CSSProperties } from "react";
import { geometrie, Notensystem, vorzeichnungPlatz, type NotenKopf } from "@schule/noten/src/Notensystem";
import { vzSpalten, type Vorzeichnung } from "@schule/noten/src/vorzeichnung";
import { Rhythmus, rhythmusMasse, rhythmusZeilen, TaktartBild } from "@schule/noten/src/RhythmusZeile";
import { Klaviatur, type TastenMarke } from "@schule/noten/src/Klaviatur";
import { istSchwarz, lageText, positionVon, type Schluessel, type Ton } from "@schule/noten/src/tonhoehe";
import { taktName } from "@schule/noten/src/rhythmus";
import type { Anzeige } from "../../../content/musik/aufgaben";
import { akkordBeschreibung, gabelBeschreibung, rhythmusTeile, SCHLUESSEL_NAME, vorzeichnungBeschreibung } from "../../../content/musik/anzeige-text";

/** Linienabstand in Pixeln: groß genug zum Lesen auf dem iPad und am Beamer */
export const ABSTAND = 14;
export const RHYTHMUS_ABSTAND = 16;
/** Rhythmus in Antwortknöpfen und Zuordnen-Karten: etwas kleiner, dafür nur so hoch wie nötig (knapp) */
const RHYTHMUS_KLEIN = 14;
const WEISS_BREITE = 34;
/** Längste Rhythmuszeile in Pixeln (Bühne in voller Kartenbreite, Antwortknopf); längere Rhythmen brechen nach ganzen Takten um */
const RHYTHMUS_ZEILE = 720;
const RHYTHMUS_ZEILE_KLEIN = 560;

type RhythmusAnzeige = Extract<Anzeige, { art: "rhythmus" }>;
const rhythmusZeilenVon = (a: RhythmusAnzeige, klein?: boolean) =>
  rhythmusZeilen({ elemente: a.elemente, takt: a.takt, taktartZeigen: a.taktartZeigen, auftakt: a.auftakt, abstand: klein ? RHYTHMUS_KLEIN : RHYTHMUS_ABSTAND }, klein ? RHYTHMUS_ZEILE_KLEIN : RHYTHMUS_ZEILE);

/**
 * Natürliche Breite eines Bildes in Pixeln (ein Rhythmus ungebrochen), soweit sie die Anordnung bestimmt; sonst 0.
 * MusikRunde stellt breite Bilder unter den Auftrag (volle Kartenbreite) statt in die schmale linke Spalte.
 */
export function bildBreite(anzeige: Anzeige | undefined, klein?: boolean): number {
  if (anzeige?.art !== "rhythmus") return 0;
  return rhythmusMasse({ elemente: anzeige.elemente, takt: anzeige.takt, taktartZeigen: anzeige.taktartZeigen, auftakt: anzeige.auftakt, abstand: klein ? RHYTHMUS_KLEIN : RHYTHMUS_ABSTAND }).breite;
}

/** Notensystem mit mehreren Noten nebeneinander; `noten` erlaubt Farben und Versatz (Rückmeldung) */
export function NotenBild({ schluessel, noten, beschreibung, minPos, maxPos, vorzeichnung }: { schluessel: Schluessel; noten: NotenKopf[]; beschreibung: string; minPos?: number; maxPos?: number; vorzeichnung?: Vorzeichnung }) {
  const s = ABSTAND;
  const positionen = noten.map((k) => positionVon(k.ton, schluessel));
  // Mehrere Noten (Vergleich) stehen nebeneinander, je vier Linienabstände; eine Note (auch mit Lösungsnote daneben) in der Mitte
  const mehrere = noten.length > 1 && noten.every((k) => k.dx === undefined);
  // ohne Noten (nur Vorzeichnung) genügt ein schmales System
  const breite = noten.length === 0 ? 7 : mehrere ? 7 + noten.length * 4 : 14;
  const g = geometrie({ abstand: s, schluessel, minPos: Math.min(minPos ?? 0, ...positionen), maxPos: Math.max(maxPos ?? 8, ...positionen), breiteInAbstaenden: breite, vorzeichnung });
  // Notensystem.tsx setzt alle Noten auf notenX + dx: für mehrere Noten die Spalten ab 7 Linienabständen
  const verteilt = mehrere ? noten.map((k, i) => ({ ...k, dx: 7 + 4 * i - g.notenX / s + vorzeichnungPlatz(vorzeichnung) })) : noten;
  return (
    <div className="mu-bild">
      <Notensystem g={g} schluessel={schluessel} noten={verteilt} vorzeichnung={vorzeichnung} beschreibung={beschreibung} />
    </div>
  );
}

const schluesselName = (s: Schluessel) => SCHLUESSEL_NAME[s];

/** Beschreibung einer Note für Bildschirmleser: nur die Lage, nie der Name (der wäre oft die Lösung) */
export const notenBeschreibung = (schluessel: Schluessel, toene: readonly Ton[], beschriftung?: readonly string[]) =>
  `Notensystem mit ${schluesselName(schluessel)}: ${toene.map((t, i) => `${beschriftung?.[i] ? `Note ${beschriftung[i]} ` : "Note "}${lageText(positionVon(t, schluessel))}`).join(", ")}`;

/** Akkord: alle Töne in einer Spalte, Vorzeichen versetzt; `name` steht als Kurztext darüber */
export function AkkordBild({ schluessel, toene, name }: { schluessel: Schluessel; toene: Ton[]; name?: string }) {
  const spalten = vzSpalten(toene, schluessel);
  const noten: NotenKopf[] = toene.map((ton, i) => ({ ton, vzSpalte: spalten[i] }));
  const positionen = toene.map((t) => positionVon(t, schluessel));
  const g = geometrie({ abstand: ABSTAND, schluessel, minPos: Math.min(0, ...positionen), maxPos: Math.max(8, ...positionen), breiteInAbstaenden: 12 });
  return (
    <div className="mu-bild mu-bild--akkord">
      {name && <p className="mu-bild__name">{name}</p>}
      <Notensystem g={g} schluessel={schluessel} noten={noten} beschreibung={akkordBeschreibung(schluessel, toene, name)} />
    </div>
  );
}

/** Gabelzeichen < (auf) oder > (zu): zwei Linien, die sich öffnen oder zusammenlaufen */
export function GabelBild({ richtung, abstand }: { richtung: "auf" | "zu"; abstand: number }) {
  const s = abstand;
  const breite = 9 * s;
  const hoehe = 2.6 * s;
  const mitte = hoehe / 2;
  const halb = 1.0 * s;
  const rand = 0.2 * s;
  // auf: Spitze links, offenes Ende rechts; zu: offenes Ende links, Spitze rechts
  const offen = richtung === "auf" ? breite - rand : rand;
  const spitze = richtung === "auf" ? rand : breite - rand;
  const stift = { stroke: "var(--noten-tinte, #1d1b19)", strokeWidth: Math.max(2.2, 0.17 * s), strokeLinecap: "round" as const };
  return (
    <div className="mu-bild">
      <svg width={breite} height={hoehe} viewBox={`0 0 ${breite} ${hoehe}`} role="img" aria-label={gabelBeschreibung(richtung)} style={{ display: "block", overflow: "visible" }}>
        <line x1={spitze} y1={mitte} x2={offen} y2={mitte - halb} {...stift} />
        <line x1={spitze} y1={mitte} x2={offen} y2={mitte + halb} {...stift} />
      </svg>
    </div>
  );
}

/**
 * Klaviatur, die immer ganz zu sehen ist: Sie schrumpft mit der Spalte (musik.css), statt abgeschnitten zu werden. Erst unter
 * einer Mindestbreite je weißer Taste (Fingerbreite) darf sie seitlich rollen, dann beginnt sie links (nie links abgeschnitten).
 */
export function KlaviaturBild({ von, bis, marken, namen, onTaste, deaktiviert, beschreibung, zaehlweg }: { von: number; bis: number; marken: Record<number, TastenMarke>; namen?: readonly number[]; onTaste?: (m: number) => void; deaktiviert?: boolean; beschreibung?: string; zaehlweg?: { start: number; ziel: number } }) {
  let weisse = 0;
  for (let m = von; m <= bis; m++) if (!istSchwarz(m)) weisse++;
  return (
    <div className="mu-klaviatur" role={onTaste ? "group" : "img"} aria-label={beschreibung ?? "Klaviatur"} style={{ "--mu-weisse": weisse } as CSSProperties}>
      <Klaviatur von={von} bis={bis} weissBreite={WEISS_BREITE} hoehe={150} marken={marken} namen={namen} deaktiviert={deaktiviert ?? !onTaste} onTaste={onTaste} zaehlweg={zaehlweg} />
    </div>
  );
}

export default function AnzeigeBild({ anzeige, klein }: { anzeige: Anzeige; klein?: boolean }) {
  switch (anzeige.art) {
    case "text":
      return <p className={anzeige.stil === "dynamik" ? "mu-anzeige-text mu-anzeige-text--dynamik" : "mu-anzeige-text"}>{anzeige.text}</p>;
    case "noten":
      return (
        <NotenBild
          schluessel={anzeige.schluessel}
          noten={anzeige.toene.map((ton, i) => ({ ton, beschriftung: anzeige.beschriftung?.[i] }))}
          vorzeichnung={anzeige.vorzeichnung}
          beschreibung={
            anzeige.vorzeichnung
              ? `Notensystem mit ${vorzeichnungBeschreibung(anzeige.schluessel, anzeige.vorzeichnung)}${anzeige.toene.length ? `; ${notenBeschreibung(anzeige.schluessel, anzeige.toene, anzeige.beschriftung).replace(/^Notensystem mit [^:]+: /, "")}` : ""}`
              : notenBeschreibung(anzeige.schluessel, anzeige.toene, anzeige.beschriftung)
          }
        />
      );
    case "akkord":
      return <AkkordBild schluessel={anzeige.schluessel} toene={anzeige.toene} name={anzeige.name} />;
    case "vorzeichnung":
      return <NotenBild schluessel={anzeige.schluessel} noten={[]} vorzeichnung={anzeige.vorzeichnung} beschreibung={`Notensystem mit ${vorzeichnungBeschreibung(anzeige.schluessel, anzeige.vorzeichnung)}`} />;
    case "gabel":
      return <GabelBild richtung={anzeige.richtung} abstand={klein ? 12 : RHYTHMUS_ABSTAND} />;
    case "rhythmus": {
      const beschreibung = `${anzeige.takt && anzeige.taktartZeigen !== false ? `${taktName(anzeige.takt)}: ` : "Rhythmus: "}${rhythmusTeile(anzeige).join(", ")}`;
      const zeilen = anzeige.ohneLinie ? [] : rhythmusZeilenVon(anzeige, klein);
      if (zeilen.length > 1) {
        // umbrochen: eine Zeile je Gruppe ganzer Takte, linksbündig untereinander; vorgelesen wird der ganze Rhythmus einmal
        return (
          <div className="mu-bild">
            <div className="mu-rhythmus-zeilen" role="img" aria-label={beschreibung}>
              {zeilen.map((z) => (
                <Rhythmus key={z.start} elemente={z.elemente} takt={anzeige.takt} taktartZeigen={z.taktartZeigen} auftakt={z.auftakt} ende={z.ende} abstand={klein ? RHYTHMUS_KLEIN : RHYTHMUS_ABSTAND} knapp={klein} />
              ))}
            </div>
          </div>
        );
      }
      return (
        <div className="mu-bild">
          <Rhythmus elemente={anzeige.elemente} takt={anzeige.takt} taktartZeigen={anzeige.taktartZeigen} ohneLinie={anzeige.ohneLinie} auftakt={anzeige.auftakt} abstand={klein ? RHYTHMUS_KLEIN : RHYTHMUS_ABSTAND} knapp={klein} beschreibung={beschreibung} />
        </div>
      );
    }
    case "taktart":
      return (
        <div className="mu-bild">
          <TaktartBild takt={anzeige.takt} abstand={klein ? 12 : RHYTHMUS_ABSTAND} beschreibung={taktName(anzeige.takt)} />
        </div>
      );
    case "klaviatur":
      return (
        <KlaviaturBild
          von={anzeige.von}
          bis={anzeige.bis}
          namen={anzeige.namen}
          marken={Object.fromEntries(anzeige.markiert.map((m) => [m, "aktiv" as const]))}
          beschreibung={`Klaviatur mit ${anzeige.markiert.length === 1 ? "einer markierten Taste" : `${anzeige.markiert.length} markierten Tasten`}${anzeige.zaehlweg ? " und nummeriertem Zählweg" : ""}`}
          zaehlweg={anzeige.zaehlweg && anzeige.markiert.length === 2 ? { start: anzeige.markiert[0], ziel: anzeige.markiert[1] } : undefined}
        />
      );
  }
}
