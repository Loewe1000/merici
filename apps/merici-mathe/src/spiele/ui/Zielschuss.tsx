// Baustein „Zielschuss“ (Oberfläche): eine Größe auf einer Skala treffen, entweder auf einem Zahlenstrahl (mit Zoom) oder als
// Winkel (Schenkel drehen). Regeln und Auswertung: ../zielschuss.ts. Bühnen: ZielschussSzene.tsx und ZielschussWinkel.tsx.
// Bedienung: Antippen, Ziehen, dann wenige Feinschritte. Einmal je Spiel darf das Kind einen Goldschuss wagen.
// Nach dem Schuss fliegt das Geschoss, dann zeigt die App die richtige Stelle, den Abstand und Punkte nach Nähe.
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useGefuehl } from "@schule/kern/src/ui/spiele/gefuehl/kontext";
import { funken, wenigBewegung } from "@schule/kern/src/ui/spiele/gefuehl/funken";
import { klang } from "@schule/kern/src/ui/spiele/gefuehl/ton";
import { ImSpielKopf } from "@schule/kern/src/ui/spiele/kopfSlot";
import { profil } from "@schule/kern/src/shared/profil";
import { RichText } from "../../ui/content/richText";
import {
  ABZUG, ausschnittVon, begrenzen, bewerte, FEINSCHRITTE, goldPunkte, lupeFalschText, MINDEST_PUNKTE, punkteWort, rastern, rueckmeldung, rundenPunkte, strahlTipp, winkelAusRichtung, zahlText,
  zielImAusschnitt, type ZielRunde,
} from "../zielschuss";
import { Auftrag, Knopfleiste } from "./runden";
import { SB, SH, StrahlSzene, X0, X1, type Schussbild, type StrahlThema, type Thema } from "./ZielschussSzene";
import { CX, CY, WB, WinkelSzene } from "./ZielschussWinkel";
import "./spiele-mathe.css";
import "./zielschuss.css";

export interface ZielschussProps {
  runden: ZielRunde[];
  /** Bühne des Spiels */
  thema: Thema;
  /** für den Rekord je Stufe (nur auf diesem Gerät) */
  stufe: number;
  /** Punkte für „geschafft“ (alle Runden zusammen) */
  mindest?: number;
  onFertig: (geschafft: boolean) => void;
}

const KNOPF_TEXT: Record<Thema, string> = { insel: "Feuer!", wiese: "Pfeil abschießen", all: "Rakete starten", leuchtturm: "Licht an!" };

/** Zeilen untereinander: jede Rechnung steht für sich */
function Zeilen({ text }: { text: string }) {
  return <>{text.split("\n").map((z, i) => <span key={i} className="zsch-zeile"><RichText text={z} /></span>)}</>;
}

/** so viele Runden am Stück mit mindestens 2 Punkten, bis zur letzten */
const serieVon = (punkte: number[]) => punkte.reduce((s, p) => (p >= 2 ? s + 1 : 0), 0);

export function Zielschuss({ runden, thema, stufe, mindest = MINDEST_PUNKTE, onFertig }: ZielschussProps) {
  const [nr, setNr] = useState(0);
  const [punkte, setPunkte] = useState<number[]>([]);
  const [goldFrei, setGoldFrei] = useState(true);
  const gemeldet = useRef(false);
  const summe = punkte.reduce((a, b) => a + b, 0);
  const letzte = nr === runden.length - 1;
  const rekordKey = `${profil.storage.dot}.zielschuss-rekord:${thema}:${stufe}`;
  const [rekord] = useState(() => { try { return Number(localStorage.getItem(rekordKey)) || 0; } catch { return 0; } });
  const abschluss = punkte.length === runden.length
    ? (summe >= mindest ? `Geschafft! ${punkteWort(summe)} gesammelt.` : `${punkteWort(summe)}. Für diese Stufe brauchst du ${mindest}.`)
      + (rekord > 0 && summe > rekord ? " Neuer Rekord!" : "")
    : null;
  useEffect(() => {
    if (punkte.length !== runden.length || summe <= rekord) return;
    try { localStorage.setItem(rekordKey, String(summe)); } catch { /* ohne Speicher gibt es keinen Rekord */ }
  }, [punkte.length, runden.length, summe, rekord, rekordKey]);
  const { melde } = useGefuehl();

  const schuss = (p: number) => setPunkte((alt) => (alt.length > nr ? alt : [...alt, p]));
  // Das Ende meldet sich erst, wenn man den letzten Schuss gesehen hat
  const fertig = useRef(onFertig);
  fertig.current = onFertig;
  useEffect(() => {
    if (punkte.length !== runden.length || gemeldet.current) return;
    const uhr = setTimeout(() => { gemeldet.current = true; fertig.current(punkte.reduce((a, b) => a + b, 0) >= mindest); }, 1900);
    return () => clearTimeout(uhr);
  }, [punkte, runden.length, mindest]);

  return (
    <div className={"zsch thema-" + thema}>
      <Schuss key={nr} r={runden[nr]} runden={runden} rekord={rekord} thema={thema} nr={nr} anzahl={runden.length} punkte={punkte} mindest={mindest} letzte={letzte} abschluss={abschluss} goldFrei={goldFrei}
        onGold={() => setGoldFrei(false)} onSchuss={schuss} onWeiter={() => { setNr(nr + 1); melde("runde"); }} />
    </div>
  );
}

/** 0 bis 1 in `ms` Millisekunden, sobald `an` gesetzt ist (bei „weniger Bewegung“ sofort 1) */
function useFlug(an: boolean, ms: number): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!an) return;
    if (wenigBewegung()) { setT(1); return; }
    let bild = 0;
    const start = performance.now();
    const lauf = (jetzt: number) => {
      const x = Math.min(1, Math.max(0, (jetzt - start) / ms));
      setT(x);
      if (x < 1) bild = requestAnimationFrame(lauf);
    };
    bild = requestAnimationFrame(lauf);
    // Falls der Browser im Hintergrund keine Bilder zeichnet, kommt das Ergebnis trotzdem
    const sicher = setTimeout(() => setT(1), ms + 250);
    return () => { cancelAnimationFrame(bild); clearTimeout(sicher); };
  }, [an, ms]);
  return t;
}

// ---------- eine Runde ----------

/** Weg in Pixeln, bis aus einem Tipp eine Ziehbewegung wird */
const TIPP_WEG = 12;
/** Zusätzlicher Himmel über der Strahl-Bühne: je höher der Bildschirm, desto mehr Platz für Flug und Sammlung */
function useHimmel(): number {
  const messe = () => (window.matchMedia("(orientation: landscape) and (min-width: 900px)").matches ? 160 : window.innerWidth >= 600 ? 220 : 90);
  const [h, setH] = useState(messe);
  useEffect(() => {
    const neu = () => setH(messe());
    window.addEventListener("resize", neu);
    return () => window.removeEventListener("resize", neu);
  }, []);
  return h;
}

const stellenVon = (x: number) => { const s = String(x); const i = s.indexOf("."); return i < 0 ? 0 : s.length - i - 1; };

function Schuss({ r, runden, rekord, thema, nr, anzahl, punkte, mindest, letzte, abschluss, goldFrei, onGold, onSchuss, onWeiter }: {
  r: ZielRunde; runden: ZielRunde[]; rekord: number; thema: Thema; nr: number; anzahl: number; punkte: number[]; mindest: number; letzte: boolean; abschluss: string | null;
  goldFrei: boolean; onGold: () => void; onSchuss: (p: number) => void; onWeiter: () => void;
}) {
  const z = r.zoom;
  const [wert, setWert] = useState<number | null>(null);
  const [phase, setPhase] = useState<"grob" | "fein">(z ? "grob" : "fein");
  const [fv, setFv] = useState<number | null>(null);
  const [erg, setErg] = useState<(Schussbild & { p: number }) | null>(null);
  const [gold, setGold] = useState(false);
  const [vf, setVf] = useState<{ ok: boolean; text: string } | null>(null);
  /** bleibt auch nach „Zurück“ gesetzt */
  const [probeFalsch, setProbeFalsch] = useState(false);
  const [lupeNeu, setLupeNeu] = useState(false);
  const [codeOk, setCodeOk] = useState(false);
  const [codeFalsch, setCodeFalsch] = useState<string[]>([]);
  const abzug: boolean | "lupe" | "code" = probeFalsch || (codeFalsch.length ? "code" : lupeNeu ? "lupe" : false);
  const oben = useHimmel();
  /** noch erlaubte Feinschritte in dieser Runde */
  const [rest, setRest] = useState(FEINSCHRITTE);
  /** Fingerdruck: Wert wird erst beim Loslassen (Tipp, höchstens 12 px Weg) oder nach erkennbarer Ziehbewegung gesetzt */
  const druck = useRef<{ x: number; y: number; gezogen: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const { melde } = useGefuehl();

  const winkel = r.art === "winkel";
  const t = useFlug(!!erg, winkel ? 950 : 1300);
  const da = !!erg && t >= 1;
  const gewirkt = useRef(false);
  useEffect(() => {
    if (!da || !erg || gewirkt.current) return;
    gewirkt.current = true;
    onSchuss(erg.p);
    // „true“: Wirkung ohne Zählen, sonst zeigt das Ende „Fehler 0“, auch nach lauter Fehlschüssen
    if (erg.p >= 3) {
      melde("richtig", true);
      const preis = svgRef.current?.querySelector(".zsch-preis, .zsch-schiff, .zsch-peng");
      if (preis) funken(preis, { anzahl: 18, weite: 90 });
    } else if (erg.p === 2) melde("teil", true);
    else if (erg.p === 1) klang("plopp");
    else melde("daneben", true);
  }, [da, erg, melde, onSchuss]);

  const imZoom = !!z && phase === "fein" && fv != null;
  const zielDrin = fv != null && zielImAusschnitt(r, fv);
  // Falscher Ausschnitt: nach dem Einschlag zurück auf die ganze Strecke, dort sieht man das Ziel
  const gezoomt = imZoom && (!da || zielDrin);
  const sichtVon = gezoomt && fv != null ? fv : r.von;
  const sichtBis = gezoomt && fv != null && z ? fv + z.breite : r.bis;
  const schritt = imZoom && z ? z.schritt : r.schritt;
  const grob = !!z && phase === "grob";

  const aufPunkt = (e: PointerEvent<SVGSVGElement>, tippen: boolean) => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    if (!winkel) {
      const w = sichtVon + ((p.x - X0) / (X1 - X0)) * (sichtBis - sichtVon);
      setWert(strahlTipp(w, schritt[0], sichtVon, sichtBis, grob));
    } else {
      const w = winkelAusRichtung(p.x - CX, p.y - CY, r.basis ?? 0, r.drehsinn ?? 1, tippen ? null : wert);
      setWert(begrenzen(rastern(w, schritt[0]), 0, 360));
    }
  };
  const schieben = (d: number) => {
    if (wert == null || erg || grob || rest <= 0) return;
    const neu = begrenzen(rastern(wert + d, schritt[0]), sichtVon, sichtBis);
    if (neu === wert) return;
    setWert(neu);
    setRest(rest - 1);
  };
  const taste = (e: KeyboardEvent) => {
    const d = schritt[0];
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); schieben(-d); }
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); schieben(d); }
  };
  const schiessen = () => {
    if (wert == null || erg) return;
    const sicher = rundenPunkte(bewerte(r, wert).punkte, !!abzug);
    const p = gold ? goldPunkte(sicher) : sicher;
    if (gold) onGold();
    klang("plopp");
    setErg({ punkte: sicher, p, tipp: wert, gold });
  };
  const hineinzoomen = () => {
    if (wert == null || !z) return;
    setFv(ausschnittVon(wert, r));
    setWert(null); // im Ausschnitt neu und bewusst tippen
    setPhase("fein");
  };
  const zurueck = () => { setPhase("grob"); setFv(null); setVf(null); setWert(null); };
  /** Tank der Rakete: leer, halb (Code gelöst), voll (Vergleich gelöst) */
  const tank = r.vorfrage ? (erg || vf?.ok ? 2 : codeOk ? 1 : 0) : null;
  const lupeFalsch = !!r.vorfrage && imZoom && !zielDrin && !erg && fv != null ? lupeFalschText(r, fv) : null;
  const frageOffen = !!r.vorfrage && imZoom && !vf?.ok && !erg && !lupeFalsch;
  const lupeNeuWaehlen = () => { setLupeNeu(true); setGold(false); zurueck(); };
  const antworte = (a: "kleiner" | "groesser") => {
    const v = r.vorfrage;
    if (!v) return;
    if (a === v.antwort) { setVf({ ok: true, text: v.richtig }); melde("teil", true); return; }
    setProbeFalsch(true);
    melde("daneben", true);
    setVf({ ok: false, text: `${v.falsch}\nDiese Runde gibt ${punkteWort(ABZUG)} weniger.` });
  };
  const zuende = (w: string) => {
    const c = r.vorfrage?.code;
    if (!c) return;
    if (w === c.loesung) { setCodeOk(true); klang("treffer"); return; }
    setCodeFalsch((alt) => [...alt, w]);
    melde("daneben", true);
  };

  const zeilen = da && erg ? rueckmeldung(r, erg.tipp, erg.punkte, fv, abzug, erg.gold) : null;
  if (zeilen && erg && erg.p >= 3) zeilen.pop(); // bei Volltreffer ohne Denkanstoß
  const art = !erg ? (vf?.ok ? "gut" : "falsch") : erg.p >= 2 ? "gut" : erg.p === 1 ? "info" : "falsch";

  const summe = punkte.reduce((a, b) => a + b, 0);
  const serie = serieVon(punkte);
  const tafel = (
    <span className="zsch-tafel" role="img" aria-label={`${summe} Punkte, Ziel ${mindest}`}>
      {serie >= 2 && <b className="zsch-serie" key={serie} aria-hidden="true">{serie} in Folge!</b>}
      <span className="zsch-felder" aria-hidden="true">
        {Array.from({ length: anzahl }, (_, i) => <i key={i} className={i < punkte.length ? "p" + Math.min(3, punkte[i]) + (punkte[i] > 3 ? " gold" : "") : i === nr ? "jetzt" : ""}>{i < punkte.length ? punkte[i] : ""}</i>)}
      </span>
      <span aria-hidden="true"><strong>{summe}</strong> / {mindest}</span>
      {rekord > 0 && <span className="zsch-rekord" aria-hidden="true">Rekord {rekord}</span>}
    </span>
  );

  const knopfText = (d: number) => `${d < 0 ? "−" : "+"}${zahlText(Math.abs(d), stellenVon(Math.abs(d)))}${r.einheit}`;
  const richtung = r.spiegel ? "Du darfst auf beiden Seiten des Stegs leuchten." : (r.drehsinn ?? 1) === 1 ? "Miss vom Steg gegen den Uhrzeigersinn." : "Miss vom Steg im Uhrzeigersinn.";
  const phasenHinweis = !erg && !frageOffen && imZoom && z && fv != null ? `Lupe von ${z.text(fv)} bis ${z.text(fv + z.breite)}. Ziele jetzt genau.` : "";
  const schatzrunde = thema === "insel" && letzte && !erg ? "Königstruhe! Diese Runde bringt doppeltes Gold." : "";
  const angaben = [winkel ? richtung : "", schatzrunde, phasenHinweis].filter(Boolean).join(" ");

  return (
    <>
      <ImSpielKopf><span className="sm-kopf"><span className="sm-runde">Runde {nr + 1}/{anzahl}</span></span></ImSpielKopf>
      <Auftrag angaben={angaben || undefined} kennzahl={tafel}>
        <RichText text={r.aufgabe} />
      </Auftrag>
      <div className={"zsch-spiel" + (winkel ? " winkel" : " strahl")}>
        <div className={"zsch-brett" + (winkel ? " winkel" : "") + (da && erg && erg.p >= 3 ? " beben" : "")}>
          <svg
            ref={svgRef}
            className={"zsch-svg" + (winkel ? " winkel" : "") + (erg ? " fertig" : "")}
            viewBox={winkel ? `0 0 ${WB} ${WB}` : `0 ${-oben} ${SB} ${SH + oben}`}
            role="img"
            aria-label={winkel ? "Winkel zum Einstellen" : "Skala zum Antippen"}
            tabIndex={0}
            onKeyDown={taste}
            onPointerDown={(e) => { if (erg) return; e.currentTarget.setPointerCapture(e.pointerId); druck.current = { x: e.clientX, y: e.clientY, gezogen: false }; }}
            onPointerMove={(e) => {
              const d = druck.current;
              if (!d || erg) return;
              if (!d.gezogen && Math.hypot(e.clientX - d.x, e.clientY - d.y) > TIPP_WEG) d.gezogen = true;
              if (d.gezogen) aufPunkt(e, wert == null);
            }}
            onPointerUp={(e) => { const d = druck.current; druck.current = null; if (d && !d.gezogen && !erg) aufPunkt(e, true); }}
            onPointerCancel={() => { druck.current = null; }}
          >
            {winkel
              ? <WinkelSzene r={r} wert={wert} erg={erg} t={t} da={da} gold={erg ? erg.gold : gold} />
              : <StrahlSzene thema={thema as StrahlThema} r={r} wert={wert} erg={erg} t={t} da={da} sichtVon={sichtVon} sichtBis={sichtBis} gezoomt={gezoomt} gold={erg ? erg.gold : gold}
                  oben={oben} serie={serie} tank={tank} letzte={letzte}
                  sammlung={{ beute: punkte.map((p, i) => ({ p, name: runden[i].zielText.split("≈ ")[1] ?? "" })), anzahl, mindest, neu: da }} />}
          </svg>
        </div>

        <div className="zsch-seite">
          {/* Fester Platz unter der Bühne: erst Bedienung, nach dem Schuss die Auswertung. So springt nichts. */}
          <div className="zsch-mitte" role="status" aria-live="polite">
            {zeilen ? (
              <div className={`sm-meldung zsch-auswertung ${art}`}>
                <p><strong><RichText text={zeilen[0]} /></strong></p>
                {zeilen.length > 1 && <p><Zeilen text={zeilen.slice(1).join("\n")} /></p>}
                {abschluss && <p><strong>{abschluss}</strong></p>}
              </div>
            ) : erg ? null : lupeFalsch ? (
              <div className="sm-meldung falsch zsch-auswertung"><p><Zeilen text={lupeFalsch.join("\n")} /></p></div>
            ) : frageOffen && r.vorfrage && !codeOk ? (
              <div className="zsch-probe zsch-code">
                <p className="zsch-code-titel">Zündcode: lade den Treibstoff</p>
                <p className="sm-aufgabe">{r.vorfrage.code.frage}</p>
                <div className="zsch-code-wahl">
                  {r.vorfrage.code.wahl.map((w) => (
                    <button key={w} type="button" className="button zsch-knopf" disabled={codeFalsch.includes(w)} onClick={() => zuende(w)}>{w}</button>
                  ))}
                </div>
                {codeFalsch.length > 0 && <p className="sm-meldung falsch"><span><Zeilen text={`${r.vorfrage.code.hilfe}\nDiese Runde gibt ${punkteWort(ABZUG)} weniger.`} /></span></p>}
              </div>
            ) : frageOffen && r.vorfrage ? (
              <div className="zsch-probe">
                <p className="zsch-code-titel">{r.vorfrage.code.frage.replace("Rechne ", "").replace(".", "")} = {r.vorfrage.code.loesung}</p>
                <p className="sm-aufgabe"><RichText text={r.vorfrage.frage} /></p>
                <button type="button" className="button zsch-knopf" onClick={() => antworte("kleiner")}>kleiner</button>
                <button type="button" className="button zsch-knopf" onClick={() => antworte("groesser")}>größer</button>
                {vf && <p className="sm-meldung falsch"><span><Zeilen text={vf.text} /></span></p>}
              </div>
            ) : (
              <>
                {vf && <p className={`sm-meldung ${art}`}><span><Zeilen text={vf.text} /></span></p>}
                {!grob && (
                  <div className="zsch-knoepfe" role="group" aria-label="Genauer einstellen">
                    {[-schritt[0], schritt[0]].map((d) => (
                      <button key={d} type="button" className="button zsch-knopf" disabled={wert == null || rest <= 0} onClick={() => schieben(d)}
                        aria-label={`${d < 0 ? "kleiner" : "größer"} um ${knopfText(Math.abs(d)).slice(1)}`}>{knopfText(d)}</button>
                    ))}
                    <span className="zsch-rest">{rest === 1 ? "noch 1 Feinschritt" : rest === 0 ? "keine Feinschritte mehr" : `noch ${rest} Feinschritte`}</span>
                    {goldFrei && !abzug && (
                      <button type="button" className="button zsch-knopf zsch-goldknopf" aria-pressed={gold} onClick={() => { setGold(!gold); klang("plopp"); }}>
                        <i aria-hidden="true" /> Goldschuss
                      </button>
                    )}
                  </div>
                )}
                {grob && <p className="zsch-hinweis">{wert == null ? "Tippe zuerst grob, wo die Zahl liegt." : "Passt der Bereich? Dann nimm die Lupe."}</p>}
                {gold && !grob && <p className="zsch-hinweis">Volltreffer gibt 6 Punkte. Alles andere gibt 0.</p>}
              </>
            )}
          </div>
          <Knopfleiste>
            {/* Mit Vorfrage gilt der Ausschnitt: die Frage nennt k,5 und würde sonst das richtige Fenster verraten */}
            {!erg && imZoom && !r.vorfrage && <button type="button" className="button" onClick={zurueck}>Zurück zur ganzen Strecke</button>}
            {!erg && grob && <button type="button" className="button primary" disabled={wert == null} onClick={hineinzoomen}>Mit der Lupe hinein</button>}
            {lupeFalsch && <button type="button" className="button primary" onClick={lupeNeuWaehlen}>{lupeNeu || codeFalsch.length || probeFalsch ? "Neu wählen" : `Neu wählen (${punkteWort(ABZUG)} weniger)`}</button>}
            {!erg && !frageOffen && !grob && !lupeFalsch && <button type="button" className="button primary" disabled={wert == null} onClick={schiessen}>{KNOPF_TEXT[thema]}</button>}
            {da && !letzte && <button type="button" className="button primary" autoFocus onClick={onWeiter}>Nächste Runde</button>}
          </Knopfleiste>
        </div>
      </div>
    </>
  );
}
