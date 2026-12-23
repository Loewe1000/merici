// Baustein „Zielschuss“ (Oberfläche): eine Größe auf einer Skala treffen, entweder auf einem Zahlenstrahl (mit Zoom) oder als
// Winkel (Schenkel drehen). Regeln und Auswertung: ../zielschuss.ts. Bedienung: Antippen, Ziehen, dann wenige Feinschritte.
// Nach dem Schuss zeigt die App die richtige Stelle, den Abstand und Punkte nach Nähe; danach „Nächste Runde“.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { RichText } from "../../ui/content/richText";
import {
  ausschnittVon, begrenzen, bewerte, FEINSCHRITTE, MINDEST_PUNKTE, rastern, reihe, rueckmeldung, rundenPunkte, strahlTipp, werteReihe, winkelAusRichtung, zahlText,
  zielImAusschnitt, type ZielRunde,
} from "../zielschuss";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, type Runden } from "./runden";
import "./spiele-mathe.css";
import "./zielschuss.css";

export interface ZielschussProps {
  runden: ZielRunde[];
  /** Punkte für „geschafft“ (alle Runden zusammen) */
  mindest?: number;
  /** zusätzlicher Satz unter der Bedienhilfe (z. B. „Ohne Taschenrechner.“) */
  onFertig: (geschafft: boolean) => void;
}

export function Zielschuss({ runden, mindest = MINDEST_PUNKTE, onFertig }: ZielschussProps) {
  const [nr, setNr] = useState(0);
  const [punkte, setPunkte] = useState<number[]>([]);
  const gemeldet = useRef(false);
  const summe = punkte.reduce((a, b) => a + b, 0);
  const letzte = nr === runden.length - 1;
  const max = runden.length * 3;
  const abschluss = punkte.length === runden.length
    ? (summe >= mindest ? `Geschafft! ${summe} von ${max} Punkten.` : `${summe} von ${max} Punkten. Für diese Stufe brauchst du ${mindest}.`)
    : null;

  const schuss = (p: number) => {
    const neu = [...punkte, p];
    setPunkte(neu);
    if (neu.length === runden.length && !gemeldet.current) {
      gemeldet.current = true;
      onFertig(neu.reduce((a, b) => a + b, 0) >= mindest);
    }
  };

  return (
    <div className={"zsch" + (runden[0]?.art === "winkel" ? " winkel" : "")}>
      <Schuss key={nr} r={runden[nr]} nr={nr} anzahl={runden.length} summe={summe} mindest={mindest} letzte={letzte} abschluss={abschluss} onSchuss={schuss} onWeiter={() => setNr(nr + 1)} />
    </div>
  );
}

// ---------- eine Runde ----------

const SB = 800, SH = 260, X0 = 50, X1 = 750, LY = 140; // Strahl: Breite/Höhe der Zeichnung, Enden, Höhe der Achse
const WB = 560, CX = 280, CY = 280, ARM = 200, BOGEN = 70; // Winkel: Zeichnung, Scheitelpunkt, Schenkellänge, Bogen
const RAD = Math.PI / 180;
/** Weg in Pixeln, bis aus einem Tipp eine Ziehbewegung wird */
const TIPP_WEG = 12;

/** Beschriftung im SVG: Brüche „3/4“ und „1 2/3“ gestapelt mit Bruchstrich, sonst Text */
function Beschr({ x, y, text, anker = "middle", klasse }: { x: number; y: number; text: string; anker?: "start" | "middle" | "end"; klasse?: string }) {
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(text.replace(/\u00a0/g, " "));
  if (!m) return <text className={klasse} x={x} y={y} textAnchor={anker}>{text}</text>;
  const breite = Math.max(m[2].length, m[3].length) * 11 + 8;
  const ganz = m[1] ? m[1].length * 12 + 6 : 0;
  const xc = anker === "start" ? x + ganz + breite / 2 : anker === "end" ? x - breite / 2 : x + ganz / 2;
  return (
    <g className={klasse}>
      {m[1] && <text x={xc - breite / 2 - 4} y={y} textAnchor="end">{m[1]}</text>}
      <text x={xc} y={y - 8} textAnchor="middle" className="bruch">{m[2]}</text>
      <line x1={xc - breite / 2} x2={xc + breite / 2} y1={y - 5} y2={y - 5} className="bruchstrich" />
      <text x={xc} y={y + 14} textAnchor="middle" className="bruch">{m[3]}</text>
    </g>
  );
}

const stellenVon = (x: number) => { const s = String(x); const i = s.indexOf("."); return i < 0 ? 0 : s.length - i - 1; };

function Schuss({ r, nr, anzahl, summe, mindest, letzte, abschluss, onSchuss, onWeiter }: {
  r: ZielRunde; nr: number; anzahl: number; summe: number; mindest: number; letzte: boolean; abschluss: string | null; onSchuss: (p: number) => void; onWeiter: () => void;
}) {
  const z = r.zoom;
  const [wert, setWert] = useState<number | null>(null);
  const [phase, setPhase] = useState<"grob" | "fein">(z ? "grob" : "fein");
  const [fv, setFv] = useState<number | null>(null);
  const [erg, setErg] = useState<{ punkte: number; tipp: number } | null>(null);
  const [vf, setVf] = useState<{ ok: boolean; text: string } | null>(null);
  /** bleibt auch nach „Zurück“ gesetzt */
  const [probeFalsch, setProbeFalsch] = useState(false);
  /** noch erlaubte Feinschritte in dieser Runde */
  const [rest, setRest] = useState(FEINSCHRITTE);
  /** Fingerdruck: Wert wird erst beim Loslassen (Tipp, höchstens 12 px Weg) oder nach erkennbarer Ziehbewegung gesetzt */
  const druck = useRef<{ x: number; y: number; gezogen: boolean } | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const imZoom = !!z && phase === "fein" && fv != null;
  const zielDrin = fv != null && zielImAusschnitt(r, fv);
  const gezoomt = imZoom && (!erg || zielDrin);
  const sichtVon = gezoomt && fv != null ? fv : r.von;
  const sichtBis = gezoomt && fv != null && z ? fv + z.breite : r.bis;
  const schritt = imZoom && z ? z.schritt : r.schritt;
  const winkel = r.art === "winkel";
  const grob = !!z && phase === "grob";

  const aufPunkt = (e: PointerEvent<SVGSVGElement>, tippen: boolean) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rc = svg.getBoundingClientRect();
    const vx = ((e.clientX - rc.left) / rc.width) * (winkel ? WB : SB);
    const vy = ((e.clientY - rc.top) / rc.height) * (winkel ? WB : SH);
    if (!winkel) {
      const w = sichtVon + ((vx - X0) / (X1 - X0)) * (sichtBis - sichtVon);
      setWert(strahlTipp(w, schritt[0], sichtVon, sichtBis, grob));
    } else {
      const w = winkelAusRichtung(vx - CX, vy - CY, r.basis ?? 0, r.drehsinn ?? 1, tippen ? null : wert);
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
    const p = rundenPunkte(bewerte(r, wert).punkte, probeFalsch);
    setErg({ punkte: p, tipp: wert });
    onSchuss(p);
  };
  const hineinzoomen = () => {
    if (wert == null || !z) return;
    setFv(ausschnittVon(wert, r));
    setWert(null); // im Ausschnitt neu und bewusst tippen
    setPhase("fein");
  };
  const zurueck = () => { setPhase("grob"); setFv(null); setVf(null); };
  const frageOffen = !!r.vorfrage && imZoom && !vf?.ok && !erg;
  const antworte = (a: "kleiner" | "groesser") => {
    const v = r.vorfrage;
    if (!v) return;
    if (a === v.antwort) { setVf({ ok: true, text: v.richtig }); return; }
    setProbeFalsch(true);
    setVf({ ok: false, text: `${v.falsch} Diese Runde gibt 1 Punkt weniger.` });
  };

  // Rückmeldung (nur nach einer Aktion); Bedienhinweise stehen in der Auftragskarte
  let art: "info" | "gut" | "falsch" = "info";
  let zeilen: string[] | null = null;
  if (erg) {
    art = erg.punkte >= 2 ? "gut" : erg.punkte === 1 ? "info" : "falsch";
    zeilen = rueckmeldung(r, erg.tipp, erg.punkte, fv, probeFalsch);
    if (erg.punkte === 3) zeilen = zeilen.slice(0, -1); // bei voller Punktzahl ohne Denkanstoß
    if (abschluss) zeilen = [...zeilen, abschluss];
  } else if (vf && imZoom) {
    art = vf.ok ? "gut" : "falsch";
    zeilen = [vf.text];
  }
  // Der Rahmen zeigt Runde x/y im Kopf; Zielschuss zählt Punkte statt Herzen
  const kopf: Runden = {
    runde: nr, runden: anzahl, fehler: 0, fehlerMax: 0, wartet: false, vorbei: false,
    meldung: zeilen ? { art, text: zeilen.join(" ") } : null,
    richtig: () => {}, falsch: () => {}, info: () => {}, gut: () => {}, daneben: () => {}, beenden: () => {},
  };

  const knopfText = (d: number) => `${d < 0 ? "−" : "+"}${zahlText(Math.abs(d), stellenVon(Math.abs(d)))}${r.einheit}`;
  const richtung = r.spiegel ? "Du darfst den Winkel auf beiden Seiten des festen Schenkels bauen." : (r.drehsinn ?? 1) === 1 ? "Gemessen wird gegen den Uhrzeigersinn." : "Gemessen wird im Uhrzeigersinn.";
  const phasenHinweis = !erg && !frageOffen && imZoom && z && fv != null ? `Ausschnitt von ${z.text(fv)} bis ${z.text(fv + z.breite)}. Tippe jetzt genau.` : "";
  const angaben = [winkel ? richtung : "", phasenHinweis].filter(Boolean).join(" ");

  return (
    <>
      <RundenKopf r={kopf} />
      <Auftrag angaben={angaben || undefined} kennzahl={<><strong>{summe}</strong> Punkte, Ziel {mindest}</>}>
        <RichText text={r.aufgabe} />
      </Auftrag>
      <Rueckmeldung r={kopf} />
      <div className={"zsch-spiel" + (winkel ? " winkel" : "")}>
      <div className={"zsch-brett" + (winkel ? " winkel" : "")}>
        <svg
          ref={svgRef}
          className={"zsch-svg" + (winkel ? " winkel" : "")}
          viewBox={winkel ? `0 0 ${WB} ${WB}` : `0 0 ${SB} ${SH}`}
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
          {winkel ? <WinkelZeichnung r={r} wert={wert} fertig={!!erg} /> : <StrahlZeichnung r={r} wert={wert} erg={erg} sichtVon={sichtVon} sichtBis={sichtBis} gezoomt={gezoomt} />}
        </svg>
      </div>

      <div className="zsch-seite">
      {!erg && !frageOffen && !grob && (
        <div className="zsch-knoepfe" role="group" aria-label="Genauer einstellen">
          {[-schritt[0], schritt[0]].map((d) => (
            <button key={d} type="button" className="button zsch-knopf" disabled={wert == null || rest <= 0} onClick={() => schieben(d)}
              aria-label={`${d < 0 ? "kleiner" : "größer"} um ${knopfText(Math.abs(d)).slice(1)}`}>{knopfText(d)}</button>
          ))}
          <span className="zsch-rest" aria-live="polite">{rest === 1 ? "noch 1 Feinschritt" : rest === 0 ? "keine Feinschritte mehr" : `noch ${rest} Feinschritte`}</span>
        </div>
      )}

      {frageOffen && r.vorfrage && <p className="sm-aufgabe"><RichText text={r.vorfrage.frage} /></p>}
      <Knopfleiste>
        {/* Mit Vorfrage gilt der Ausschnitt: die Frage nennt k,5 und würde sonst das richtige Fenster verraten */}
        {!erg && imZoom && !r.vorfrage && <button type="button" className="button" onClick={zurueck}>Zurück zur ganzen Strecke</button>}
        {frageOffen && (
          <>
            <button type="button" className="button" onClick={() => antworte("kleiner")}>kleiner</button>
            <button type="button" className="button" onClick={() => antworte("groesser")}>größer</button>
          </>
        )}
        {!erg && z && phase === "grob" && <button type="button" className="button primary" disabled={wert == null} onClick={hineinzoomen}>Hier hineinzoomen</button>}
        {!erg && !frageOffen && !(z && phase === "grob") && <button type="button" className="button primary" disabled={wert == null} onClick={schiessen}>Schuss abgeben</button>}
        {erg && !letzte && <button type="button" className="button primary" autoFocus onClick={onWeiter}>Nächste Runde</button>}
      </Knopfleiste>
      </div>
      </div>
    </>
  );
}

// ---------- Zeichnung: Zahlenstrahl ----------

export function StrahlZeichnung({ r, wert, erg, sichtVon, sichtBis, gezoomt }: {
  r: ZielRunde; wert: number | null; erg: { punkte: number; tipp: number } | null; sichtVon: number; sichtBis: number; gezoomt: boolean;
}) {
  const z = r.zoom;
  const x = (w: number) => X0 + ((w - sichtVon) / (sichtBis - sichtVon)) * (X1 - X0);
  const marken = gezoomt && z ? reihe(sichtVon, sichtBis, z.markenAbstand, z.text) : r.marken;
  const striche = gezoomt && z ? werteReihe(sichtVon, sichtBis, z.strichAbstand) : (erg && r.stricheDanach) || r.striche;
  const xz = x(r.ziel);
  const xm = wert == null ? null : x(wert);
  const anker = xz < 120 ? "start" : xz > SB - 120 ? "end" : "middle";
  const dist = erg ? Math.abs(erg.tipp - r.ziel) : 0;
  return (
    <>
      <line className="zsch-achse" x1={X0 - 12} y1={LY} x2={X1 + 12} y2={LY} />
      {striche.map((w) => <line key={"s" + w} className="zsch-strich" x1={x(w)} y1={LY - 9} x2={x(w)} y2={LY + 9} />)}
      {marken.map((m) => (
        <g key={"m" + m.wert}>
          <line className="zsch-marke" x1={x(m.wert)} y1={LY - 15} x2={x(m.wert)} y2={LY + 15} />
          <Beschr klasse="zsch-text" x={x(m.wert)} y={LY + 44} text={m.text} />
        </g>
      ))}
      {erg && xm != null && Math.abs(xm - xz) > 4 && (
        <g className="zsch-abstand">
          <line x1={xm} y1={LY + 76} x2={xz} y2={LY + 76} />
          <line x1={xm} y1={LY + 68} x2={xm} y2={LY + 84} />
          <line x1={xz} y1={LY + 68} x2={xz} y2={LY + 84} />
          <text className="zsch-text klein" x={(xm + xz) / 2} y={LY + 108}>{zahlText(dist, r.stellen)}{r.einheit}</text>
        </g>
      )}
      {erg && (
        <g className="zsch-ziel">
          <line x1={xz} y1={LY - 36} x2={xz} y2={LY + 36} />
          <Beschr x={xz} y={LY - 50} text={r.zielText} anker={anker} />
        </g>
      )}
      {xm != null && (
        <g className="zsch-marker">
          <line x1={xm} y1={62} x2={xm} y2={LY} />
          <circle cx={xm} cy={40} r={22} />
          <circle className="punkt" cx={xm} cy={40} r={6} />
        </g>
      )}
    </>
  );
}

// ---------- Zeichnung: Winkel ----------

export function WinkelZeichnung({ r, wert, fertig }: { r: ZielRunde; wert: number | null; fertig: boolean }) {
  const basis = r.basis ?? 0;
  const dreh = r.drehsinn ?? 1;
  const m = (w: number) => basis + dreh * w;
  const pt = (w: number, rad: number) => ({ x: CX + rad * Math.cos(m(w) * RAD), y: CY - rad * Math.sin(m(w) * RAD) });
  // Sektor mit dem gewerteten Winkel; liegt der Schenkel bei „spiegel“ auf der anderen Seite, wird dort gezeichnet
  const sektor = (w: number, rad: number, d: 1 | -1 = dreh): string => {
    const a = pt(0, rad);
    const b = { x: CX + rad * Math.cos((basis + d * w) * RAD), y: CY - rad * Math.sin((basis + d * w) * RAD) };
    return `M ${CX} ${CY} L ${a.x} ${a.y} A ${rad} ${rad} 0 ${w > 180 ? 1 : 0} ${d === 1 ? 0 : 1} ${b.x} ${b.y} Z`;
  };
  const voll = (w: number) => w >= 359.5;
  const fest = pt(0, ARM);
  const bew = wert == null ? null : pt(wert, ARM);
  const ziel = pt(r.ziel, ARM);
  const zielBeschr = pt(r.ziel, ARM + 38);
  return (
    <>
      {(r.hilfslinien ?? []).map((h) => {
        const e = pt(h.wert, ARM + 10);
        const b = pt(h.wert, ARM + 40);
        return (
          <g key={h.wert} className="zsch-hilfslinie">
            <line x1={CX} y1={CY} x2={e.x} y2={e.y} />
            <text x={b.x} y={b.y} textAnchor="middle" dominantBaseline="middle">{h.text}</text>
          </g>
        );
      })}
      {wert != null && wert > 0 && (voll(wert) ? <circle className="zsch-sektor" cx={CX} cy={CY} r={BOGEN} /> : (
        r.spiegel && wert > 180
          ? <path className="zsch-sektor" d={sektor(360 - wert, BOGEN, dreh === 1 ? -1 : 1)} />
          : <path className="zsch-sektor" d={sektor(wert, BOGEN)} />
      ))}
      {fertig && (voll(r.ziel) ? <circle className="zsch-zielbogen" cx={CX} cy={CY} r={BOGEN + 18} /> : <path className="zsch-zielbogen" d={sektor(r.ziel, BOGEN + 18)} />)}
      <line className="zsch-schenkel fest" x1={CX} y1={CY} x2={fest.x} y2={fest.y} />
      {fertig && (
        <g className="zsch-ziel">
          <line className="zsch-zielschenkel" x1={CX} y1={CY} x2={ziel.x} y2={ziel.y} />
          <text x={zielBeschr.x} y={zielBeschr.y} textAnchor="middle" dominantBaseline="middle">{r.zielText}</text>
        </g>
      )}
      {bew && (
        <g className="zsch-marker">
          <line className="zsch-schenkel beweglich" x1={CX} y1={CY} x2={bew.x} y2={bew.y} />
          <circle cx={bew.x} cy={bew.y} r={22} />
          <circle className="punkt" cx={bew.x} cy={bew.y} r={6} />
        </g>
      )}
      <circle className="zsch-scheitel" cx={CX} cy={CY} r={7} />
    </>
  );
}
