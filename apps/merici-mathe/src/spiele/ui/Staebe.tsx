// „Stäbe-Baukasten“ (Kl. 7, Kap. 4): Drei Stäbe antippen und legen. Schließen sie sich, kommt das Dreieck ins Album.
// Regeln und Generator: ../staebe.ts. Bedienung ohne Ziehen, Tippziele ab 48 px.
import { useState } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, Rueckmeldung, RundenKopf, useRunden, zahl, zufall } from "./runden";
import { dreieckEcken, erzeugeRunde, schluessel, sortiert, STAEBE_SPEZ, urteil, type StaebeRunde, type Urteil } from "../staebe";
import "./staebe.css";

const B = 560, H = 230;

function Zeichnung({ seiten, art }: { seiten: [number, number, number]; art: Urteil }) {
  const [p, q, r] = seiten;
  if (art === "ja") {
    const e = dreieckEcken(p, q, r)!;
    const s = Math.min(480 / r, 160 / e.C[1]);
    const x0 = (B - r * s) / 2, y0 = H - 36;
    const pt = (v: [number, number]) => [x0 + v[0] * s, y0 - v[1] * s] as const;
    const [ax, ay] = pt(e.A), [bx, by] = pt(e.B), [cx, cy] = pt(e.C);
    const mitte = (x1: number, y1: number, x2: number, y2: number, ox: number, oy: number, abstand: number) => {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy);
      const nx = dy / l, ny = -dx / l; // Normale
      const sg = (mx + nx - ox) ** 2 + (my + ny - oy) ** 2 > (mx - ox) ** 2 + (my - oy) ** 2 ? 1 : -1;
      return [mx + sg * nx * abstand, my + sg * ny * abstand + 6] as const;
    };
    const la = mitte(ax, ay, bx, by, cx, cy, 18), lb = mitte(ax, ay, cx, cy, bx, by, 20), lc = mitte(bx, by, cx, cy, ax, ay, 20);
    return (
      <svg viewBox={`0 0 ${B} ${H}`} className="sb-bild" role="img" aria-label={`Dreieck mit den Seiten ${p}, ${q} und ${r} Zentimeter`}>
        <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} className="sb-flaeche" />
        <line x1={ax} y1={ay} x2={bx} y2={by} className="sb-stab s3" /><line x1={ax} y1={ay} x2={cx} y2={cy} className="sb-stab s2" /><line x1={bx} y1={by} x2={cx} y2={cy} className="sb-stab s1" />
        <text x={la[0]} y={la[1]} className="sb-zahl">{r} cm</text><text x={lb[0]} y={lb[1]} className="sb-zahl">{q} cm</text><text x={lc[0]} y={lc[1]} className="sb-zahl">{p} cm</text>
      </svg>
    );
  }
  // zu kurz: die beiden kurzen Stäbe liegen flach über dem langen
  const s = 480 / r, x0 = (B - r * s) / 2, yUnten = 170, yOben = 110;
  return (
    <svg viewBox={`0 0 ${B} ${H}`} className="sb-bild" role="img" aria-label={`Die Stäbe ${p}, ${q} und ${r} Zentimeter schließen nicht`}>
      <line x1={x0} y1={yUnten} x2={x0 + r * s} y2={yUnten} className="sb-stab s3" />
      <text x={B / 2} y={yUnten + 30} className="sb-zahl">{r} cm</text>
      <line x1={x0} y1={yOben} x2={x0 + q * s} y2={yOben} className="sb-stab s2" />
      <line x1={x0 + r * s} y1={yOben} x2={x0 + (r - p) * s} y2={yOben} className="sb-stab s1" />
      <text x={x0 + (q * s) / 2} y={yOben - 16} className="sb-zahl">{q} cm</text>
      <text x={x0 + (r - p / 2) * s} y={yOben - 16} className="sb-zahl">{p} cm</text>
      {art === "nein" && <line x1={x0 + q * s} y1={yOben} x2={x0 + (r - p) * s} y2={yOben} className="sb-luecke" />}
      {art === "nein" && <text x={x0 + ((q + r - p) / 2) * s} y={yOben + 22} className="sb-luecke-text">Lücke</text>}
    </svg>
  );
}

function Mini({ seiten }: { seiten: [number, number, number] }) {
  const e = dreieckEcken(...seiten)!;
  const s = Math.min(80 / seiten[2], 56 / e.C[1]);
  const x0 = (96 - seiten[2] * s) / 2, y0 = 70;
  const pts = [e.A, e.B, e.C].map((v) => `${x0 + v[0] * s},${y0 - v[1] * s}`).join(" ");
  return <svg viewBox="0 0 96 80" className="sb-mini" aria-hidden="true"><polygon points={pts} className="sb-mini-form" /></svg>;
}

export function StaebeBaukasten({ stufe, onFertig }: SoloProps) {
  const spez = STAEBE_SPEZ[stufe];
  const [runde] = useState<StaebeRunde>(() => erzeugeRunde(stufe, zufall()));
  const r = useRunden({ runden: runde.album.length, fehler: spez.fehler, onFertig, pause: 1500 });
  const [wahl, setWahl] = useState<number[]>([]);
  const [gefunden, setGefunden] = useState<string[]>([]);
  const [probiert, setProbiert] = useState<string[]>([]);
  const [letzter, setLetzter] = useState<{ seiten: [number, number, number]; art: Urteil } | null>(null);
  const sperre = r.wartet || r.vorbei;

  const tippe = (i: number) => {
    if (sperre) return;
    setWahl((w) => (w.includes(i) ? w.filter((x) => x !== i) : w.length >= 3 ? [...w.slice(1), i] : [...w, i]));
  };

  const lege = () => {
    if (sperre || wahl.length !== 3) return;
    const seiten = sortiert(...(wahl.map((i) => runde.staebe[i]) as [number, number, number]));
    const art = urteil(...seiten);
    const key = schluessel(...seiten);
    const [p, q, l] = seiten;
    setLetzter({ seiten, art });
    setWahl([]);
    if (art === "ja") {
      if (gefunden.includes(key)) { r.info(`Dieses Dreieck liegt schon im Album. Gleiche Seiten ${p}, ${q} und ${l} cm ergeben kongruente Dreiecke (sss).`); return; }
      setGefunden([...gefunden, key]);
      const rest = runde.album.length - gefunden.length - 1;
      const gut = rest === 0 ? `Das passt. Das Album ist voll: Du hast alle ${runde.album.length} Dreiecke gefunden.` : `Das passt: Dreieck mit ${p}, ${q} und ${l} cm. Es kommt ins Album.`;
      r.richtig(gut);
      return;
    }
    if (probiert.includes(key)) { r.info(`Die Längen ${p}, ${q} und ${l} cm hast du schon probiert. Sie schließen nicht.`); return; }
    setProbiert([...probiert, key]);
    r.falsch(art === "flach"
      ? `${p} cm und ${q} cm sind zusammen genau ${l} cm. Die beiden kurzen Stäbe liegen flach auf dem langen. Das ist nur ein Strich, kein Dreieck.`
      : `${p} cm und ${q} cm sind zusammen nur ${p + q} cm. Der lange Stab hat ${l} cm. Die kurzen Stäbe reichen nicht, es bleibt eine Lücke.`);
  };

  const max = Math.max(...runde.staebe);
  return (
    <div className="sb">
      <RundenKopf r={{ ...r, runden: 1 }} extra={<span className="sm-runde" aria-label={`${gefunden.length} von ${runde.album.length} Dreiecken im Album`}>Album {gefunden.length}/{runde.album.length}</span>} />
      <Auftrag angaben="Finde alle verschiedenen Dreiecke aus dem Kasten." kennzahl={<><strong>{wahl.length}</strong> von 3 gewählt</>}>
        Wähle drei Stäbe und lege sie.
      </Auftrag>
      <Rueckmeldung r={r} />
      <div className="sb-kasten" role="group" aria-label="Stäbe im Kasten">
        {runde.staebe.map((l, i) => (
          <button key={i} type="button" className={"sb-wahl" + (wahl.includes(i) ? " an" : "")} onClick={() => tippe(i)} disabled={sperre} aria-pressed={wahl.includes(i)} aria-label={`Stab ${zahl(l)} Zentimeter`}>
            <span className="sb-balken" style={{ width: `${25 + (l / max) * 75}%` }} />
            <span className="sb-laenge">{zahl(l)} cm</span>
          </button>
        ))}
      </div>
      <div className="sb-buehne">{letzter ? <Zeichnung seiten={letzter.seiten} art={letzter.art} /> : <span className="sb-leer">Dein Dreieck</span>}</div>
      <Knopfleiste>
        <button type="button" className="button primary" onClick={lege} disabled={sperre || wahl.length !== 3}>Stäbe legen</button>
      </Knopfleiste>
      <div className="sb-album">
        {runde.album.map((a, i) => {
          const da = gefunden.includes(a.join("-"));
          return (
            <div key={i} className={"sb-karte" + (da ? " da" : "")}>
              {da ? <><Mini seiten={a} /><span className="sb-karte-text">{a.join(" · ")}</span></> : <span className="sb-fehlt" aria-label="noch nicht gefunden">?</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
