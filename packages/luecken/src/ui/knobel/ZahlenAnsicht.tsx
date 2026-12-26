// Zahlen einstellen: große Felder, fester Ziffernblock im Brett, auf Wunsch Minus und Plus oder Schalter und ein Bild, das mitzeichnet.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Delete, Minus, Play, Plus } from "lucide-react";
import { feldZahl, kannStellen, nurKnoepfe, stelleZahl, stellenVon, tippe, zeigZahl, type ZahlenBrett } from "../../content/knobel";
import { RichText } from "../content/richText";
import type { BrettProps } from "./typen";
import { abende, AutomatBild, FolgenBild, KantenBild, MaschinenBild, Teichbild, WuerfelBild } from "./ZahlenBilder";

/** Bild zu den Zahlen */
function Bild({ brett, zahlen, texte }: { brett: ZahlenBrett; zahlen: (number | null)[]; texte: string[] }): ReactNode {
  const b = brett.bild;
  if (!b) return null;
  if (b.art === "teich") return null;
  if (b.art === "maschine") return <div className="knb-bild passt" style={{ aspectRatio: "10 / 4.8" }}><MaschinenBild regel={b.maschine} text={texte[0]} stellen={stellenVon(brett, 0)} /></div>;
  if (b.art === "wuerfel") return <div className="knb-bild"><WuerfelBild kanten={b.kanten} kleine={b.kleine} zahlen={zahlen} /></div>;
  if (b.art === "folge") return <div className="knb-bild"><FolgenBild linien={b.linien} stellen={b.stellen} zahlen={zahlen} /></div>;
  return <div className="knb-bild passt" style={{ aspectRatio: `10 / ${b.von === undefined ? 2.9 : 5.2}` }}><AutomatBild zaehler={zahlen[0]} nenner={zahlen[1]} von={b.von} bis={b.bis} /></div>;
}

/** Knopf, der beim Halten weiterzählt */
function Halteknopf({ tun, aus, name, children }: { tun: () => void; aus: boolean; name: string; children: ReactNode }) {
  const jetzt = useRef(tun), uhr = useRef<number | undefined>(undefined), gehalten = useRef(false);
  jetzt.current = tun;
  const stopp = () => { window.clearTimeout(uhr.current); uhr.current = undefined; };
  useEffect(() => stopp, []);
  useEffect(() => { if (aus) stopp(); }, [aus]);
  const weiter = () => { gehalten.current = true; jetzt.current(); uhr.current = window.setTimeout(weiter, 110); };
  return (
    <button
      type="button" className="knb-stufe" aria-label={name} disabled={aus} data-keep-enter
      onPointerDown={(e) => { if (e.button !== 0) return; gehalten.current = false; stopp(); uhr.current = window.setTimeout(weiter, 450); }}
      onPointerUp={stopp} onPointerLeave={stopp} onPointerCancel={stopp} onContextMenu={(e) => e.preventDefault()}
      onClick={() => { if (gehalten.current) gehalten.current = false; else jetzt.current(); }}
    >{children}</button>
  );
}

const SCHALTER: Record<number, string> = { 1: "einsetzen", 0: "nichts", [-1]: "abschneiden" };

export function ZahlenAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const { felder } = brett, spielt = !!onStand, bild = brett.bild;
  const [aktiv, setAktiv] = useState(0);
  const zahlen = stand.texte.map(feldZahl);
  /** neu angetipptes Feld: die nächste Ziffer ersetzt die alte Zahl */
  const frisch = useRef(true);
  const mitTasten = felder.some((feld) => !nurKnoepfe(feld));
  const druecke = (taste: string) => {
    if (!onStand || nurKnoepfe(felder[aktiv])) return;
    // eine fertige Zahl mit fester Stellenzahl wird mit der nächsten Ziffer neu begonnen
    const neu = frisch.current || (felder[aktiv].genau && stand.texte[aktiv].length >= stellenVon(brett, aktiv));
    const vorher = neu && /^\d$/.test(taste) ? tippe(brett, stand, aktiv, "leer") : stand;
    frisch.current = false;
    onStand(tippe(brett, vorher, aktiv, taste));
  };
  const waehle = (i: number) => { setAktiv(i); frisch.current = true; };
  const stelle = (i: number, wert: number) => { if (!onStand) return; waehle(i); onStand(stelleZahl(brett, stand, i, wert)); };
  /** Minus und Plus: von einem leeren Feld geht es an den Anfang des Bereichs */
  const schritt = (i: number, um: 1 | -1) => (zahlen[i] === null ? Math.max(felder[i].von ?? 0, um) : zahlen[i]! + um);
  const taste = useRef<(e: KeyboardEvent) => void>(() => {});
  taste.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("[role=dialog]")) return;
    const stellbar = !!felder[aktiv].stell && felder[aktiv].stell !== "tasten";
    if (/^\d$/.test(e.key) && nurKnoepfe(felder[aktiv])) stelle(aktiv, Number(e.key));
    else if (/^\d$/.test(e.key)) druecke(e.key);
    else if (e.key === "Backspace" && nurKnoepfe(felder[aktiv])) stelle(aktiv, 0);
    else if (e.key === "Backspace") druecke("weg");
    else if (stellbar && ["ArrowUp", "ArrowDown", "+", "-"].includes(e.key)) { const um = e.key === "ArrowUp" || e.key === "+" ? 1 : -1; if (kannStellen(brett, stand, aktiv, schritt(aktiv, um))) stelle(aktiv, schritt(aktiv, um)); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") waehle((aktiv + (e.key === "ArrowRight" ? 1 : felder.length - 1)) % felder.length);
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    if (!spielt) return;
    const hoere = (e: KeyboardEvent) => taste.current(e);
    window.addEventListener("keydown", hoere);
    return () => window.removeEventListener("keydown", hoere);
  }, [spielt]);

  // Teich: die Tage ablaufen lassen; tag = gerade gezeigter Tag, null = alle
  const [tag, setTag] = useState<number | null>(null);
  useEffect(() => {
    if (tag === null) return;
    const uhr = window.setTimeout(() => setTag(tag + 1 < felder.length ? tag + 1 : null), tag + 1 < felder.length ? 620 : 900);
    return () => window.clearTimeout(uhr);
  }, [tag, felder.length]);
  const lage = JSON.stringify(stand.texte);
  useEffect(() => { setTag(null); }, [lage]);

  const zeigt = (text: string) => text.replace("-", "−");
  const eingabe = (i: number) => {
    const feld = felder[i], text = stand.texte[i], n = stellenVon(brett, i), name = `${feld.titel ?? feld.name}: ${text ? zeigt(text) : "leer"}`;
    const inhalt = feld.genau
      ? <span className="knb-zellen">{Array.from({ length: n }, (_, k) => <span key={k} className={"knb-ziffer" + (spielt && aktiv === i && k === (text.length >= n ? 0 : text.length) ? " dran" : "")}>{text[k] ?? ""}</span>)}</span>
      : <><span className="knb-ziffern" style={{ minWidth: `${Math.min(n, 3) * 0.62}em` }}>{zeigt(text)}</span>{feld.einheit && <span className="knb-einheit">{feld.einheit}</span>}</>;
    const klasse = "knb-eingabe" + (feld.genau ? " genau" : "") + (spielt && aktiv === i && mitTasten ? " aktiv" : "");
    if (!spielt || nurKnoepfe(feld)) return <div className={klasse} role="img" aria-label={name}>{inhalt}</div>;
    return <button type="button" className={klasse} aria-pressed={aktiv === i} aria-label={name} onClick={() => waehle(i)} data-keep-enter>{inhalt}</button>;
  };
  const mitStufen = (i: number, senkrecht = false) => {
    const feld = felder[i], name = feld.titel ?? feld.name;
    if (!feld.stell || feld.stell === "tasten" || feld.stell === "schalter") return eingabe(i);
    const knopf = (um: 1 | -1) => <Halteknopf name={`${name} ${um === 1 ? "plus" : "minus"} 1`} aus={!spielt || !kannStellen(brett, stand, i, schritt(i, um))} tun={() => stelle(i, schritt(i, um))}>{um === 1 ? <Plus size={22} strokeWidth={2.6} aria-hidden="true" /> : <Minus size={22} strokeWidth={2.6} aria-hidden="true" />}</Halteknopf>;
    if (!spielt && !imSpiel) return eingabe(i);
    return <div className={"knb-stufen" + (senkrecht ? " senkrecht" : "")}>{senkrecht ? <>{knopf(1)}{eingabe(i)}{knopf(-1)}</> : <>{knopf(-1)}{eingabe(i)}{knopf(1)}</>}</div>;
  };

  const block = mitTasten && (spielt || imSpiel) && (
    <div className={"knb-tasten" + (spielt ? "" : " aus")} role="group" aria-label="Ziffern">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((z) => <button key={z} type="button" className={`knb-taste z${z}`} onClick={() => druecke(z)} data-keep-enter>{z}</button>)}
      <button type="button" className="knb-taste weg" aria-label="Letzte Ziffer löschen" onClick={() => druecke("weg")} data-keep-enter><Delete size={24} aria-hidden="true" /></button>
    </div>
  );

  if (bild?.art === "teich") {
    const blaetter = abende(bild.faktor, zahlen), rest = brett.vorrat ? brett.vorrat.summe - zahlen.reduce<number>((a, z) => a + (z ?? 0), 0) : null;
    return (
      <div className="knb knb-zahlen kb-teich" style={{ "--tage": felder.length } as CSSProperties}>
        <div className="knb-tage">
          {felder.map((feld, i) => {
            const spaeter = tag !== null && i > tag;
            return (
              <div key={i} className={"knb-tag" + (tag === i ? " dran" : "") + (spaeter ? " spaeter" : "")} role="group" aria-label={feld.titel ?? feld.name}>
                <span className="knb-tagname"><b>{i + 1}.</b> Tag</span>
                <Teichbild blaetter={spaeter ? 0 : blaetter[i]} ziel={bild.ziel} letzter={i === felder.length - 1} />
                <span className="knb-abend" aria-label={`Am Abend ${zeigZahl(blaetter[i])} Blätter`}>{spaeter ? "" : zeigZahl(blaetter[i])}</span>
                {feld.stell === "schalter"
                  ? (
                    <div className="knb-schalter">
                      {Array.from({ length: (feld.bis ?? 1) - (feld.von ?? 0) + 1 }, (_, k) => (feld.bis ?? 1) - k).map((wert) => (
                        <button
                          key={wert} type="button" className={"knb-schaltwert" + (zahlen[i] === wert ? " an" : "")} aria-pressed={zahlen[i] === wert} aria-label={`${feld.titel ?? feld.name}: ${SCHALTER[wert] ?? wert}`}
                          disabled={!spielt || !kannStellen(brett, stand, i, wert)} onClick={() => stelle(i, wert)} data-keep-enter
                        >{wert > 0 ? `+${wert}` : zeigt(String(wert))}</button>
                      ))}
                    </div>
                  )
                  : mitStufen(i, true)}
              </div>
            );
          })}
        </div>
        <div className="knb-teichfuss">
          {rest !== null && <p className="knb-vorratzeile">Noch <b className="knb-zahl" key={rest}>{rest}</b> {rest === 1 && brett.vorrat!.name === "Blätter" ? "Blatt" : brett.vorrat!.name} übrig</p>}
          {(spielt || imSpiel) && <button type="button" className="knb-wahl" onClick={() => setTag(0)} disabled={tag !== null || blaetter.every((b) => b === 0)} data-keep-enter><Play size={20} aria-hidden="true" />Tage ablaufen lassen</button>}
        </div>
      </div>
    );
  }

  const bruch = brett.form === "bruch", senkrecht = felder.length > 3;
  return (
    <div className={"knb knb-zahlen" + (bild ? ` mit-bild kb-${bild.art}` : "") + (mitTasten ? "" : " ohne-tasten") + (zettel ? " mit-zettel" : "") + (felder.some((f) => f.stell) ? " mit-stufen" : "")}>
      <div className="knb-zahlenteil">
        <Bild brett={brett} zahlen={zahlen} texte={stand.texte} />
        <div className={"knb-felder" + (bruch ? " bruch" : "")} role="group" aria-label="Zahlen">
          {felder.map((feld, i) => (
            <div key={i} className="knb-feldgruppe">
              {bruch && i === 1 && <span className="knb-bruchstrich" aria-hidden="true" />}
              {!bruch && i > 0 && brett.zwischen && <span className="knb-zwischen" aria-hidden="true">{brett.zwischen[i - 1] ?? ""}</span>}
              {!bruch && i > 0 && !brett.zwischen && !feld.stell && <span className="knb-zwischen" aria-hidden="true" />}
              <div className="knb-feld">
                {bild?.art === "wuerfel" && <KantenBild kante={bild.kanten[i]} groesste={bild.kanten.at(-1)!} />}
                {mitStufen(i, senkrecht)}
                <span className="knb-feldname">{feld.titel ?? feld.name}</span>
              </div>
            </div>
          ))}
          {brett.danach && <span className="knb-zwischen">{brett.danach}</span>}
        </div>
      </div>
      {(block || zettel) && (
        <div className="knb-rechts">
          {block}
          {zettel && (
            <div className="knb-notizen" role="group" aria-label={zettel.titel}>
              <span className="knb-notiztitel">{zettel.titel}</span>
              <ol>{[...zettel.zeilen].reverse().map((zeile, i) => <li key={zettel.zeilen.length - i} className="knb-notiz">{bild?.art === "automat" ? <RichText text={zeile} /> : zeile}</li>)}</ol>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
