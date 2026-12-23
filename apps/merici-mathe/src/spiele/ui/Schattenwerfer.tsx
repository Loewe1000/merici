// Spiel „Schattenwerfer“ (Klasse 9, Kapitel 4): das Streckzentrum Z (die Lampe) auf dem Gitter finden. Logik: ../schattenwerfer.ts.
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { SoloProps } from "@schule/kern/src/ui/spiele/registry";
import { Auftrag, Knopfleiste, RundenKopf, Rueckmeldung, useRunden, type Runden } from "./runden";
import { RichText } from "../../ui/content/richText";
import {
  BREITE, FEHLER_SCHATTEN, faktorWahl, pruefeFaktor, HOEHE, ROUNDS_SCHATTEN, faktorText, loesungsText, pruefeTipp, schattenRunde, type Pt, type SRunde, type Tipp,
} from "../schattenwerfer";
import "./spiele-mathe.css";
import "./schattenwerfer.css";

const Z = 40;
const R = 28;
const bx = (x: number) => R + x * Z;
const by = (y: number) => R + (HOEHE - y) * Z;
const punkte = (t: Pt[]) => t.map((p) => `${bx(p.x)},${by(p.y)}`).join(" ");
const NAMEN = ["A", "B", "C"];

export function Schattenwerfer({ stufe, onFertig }: SoloProps) {
  const r = useRunden({ runden: ROUNDS_SCHATTEN, fehler: FEHLER_SCHATTEN, onFertig, pause: 3200 });
  const runde = useMemo(() => schattenRunde(stufe, Math.random), [stufe, r.runde]);
  return (
    <div className="schatten">
      <RundenKopf r={r} />
      <Feld key={r.runde} runde={runde} r={r} gesperrt={r.wartet || r.vorbei} />
    </div>
  );
}

function Feld({ runde, r, gesperrt }: { runde: SRunde; r: Runden; gesperrt: boolean }) {
  const [versuch, setVersuch] = useState<{ z: Pt; tipp: Tipp } | null>(null);
  const [fokus, setFokus] = useState<Pt>({ x: Math.floor(BREITE / 2), y: Math.floor(HOEHE / 2) });
  const fehler = useRef(0);
  /** Startpunkt des Fingers: ein Wisch (Scrollen) ist kein Tipp */
  const druck = useRef<[number, number] | null>(null);
  const [marke, setMarke] = useState<Pt | null>(null);
  const [faktorOk, setFaktorOk] = useState(runde.faktorGezeigt);
  const richtig = versuch?.tipp.richtig ?? false;

  const setze = (z: Pt) => {
    if (gesperrt || richtig) return;
    if (!faktorOk) { r.info("Wähle zuerst den Streckfaktor."); return; }
    setMarke(z);
    setFokus(z);
  };

  const aufstellen = () => {
    if (gesperrt || richtig || !marke) return;
    const tipp = pruefeTipp(runde, marke, fehler.current);
    setVersuch({ z: marke, tipp });
    if (tipp.richtig) r.richtig(loesungsText(runde));
    else { fehler.current += 1; r.falsch(tipp.hinweis); }
  };

  const waehleFaktor = (n: number, d: number) => {
    if (gesperrt || faktorOk) return;
    const h = pruefeFaktor(runde, n, d);
    if (h == null) { setFaktorOk(true); r.gut(`Richtig, k = ${faktorText(n, d)}.`); }
    else r.falsch(h);
  };

  const klick = (e: PointerEvent<SVGSVGElement>) => {
    const d = druck.current;
    druck.current = null;
    if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 12) return;
    const svg = e.currentTarget;
    const box = svg.getBoundingClientRect();
    const f = sicht.w / box.width;
    const x = Math.round((sicht.x + (e.clientX - box.left) * f - R) / Z);
    const y = HOEHE - Math.round((sicht.y + (e.clientY - box.top) * f - R) / Z);
    if (x < 0 || x > BREITE || y < 0 || y > HOEHE) return;
    setze({ x, y });
  };

  const taste = (e: KeyboardEvent<SVGSVGElement>) => {
    const d: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (d[e.key]) {
      e.preventDefault();
      setFokus((p) => ({ x: Math.max(0, Math.min(BREITE, p.x + d[e.key][0])), y: Math.max(0, Math.min(HOEHE, p.y + d[e.key][1])) }));
    } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setze(fokus); }
  };

  const w = BREITE * Z + 2 * R;
  const h = HOEHE * Z + 2 * R;
  const bild = versuch?.tipp.bild;
  // Ragt der eigene Schatten aus dem Gitter, zoomt das Bild heraus (Seitenverhältnis bleibt, damit nichts springt).
  // Sobald eine neue Marke gesetzt ist, gilt wieder das normale Gitter: der nächste Tipp braucht große Kästchen.
  const neueMarke = !!marke && !!versuch && (marke.x !== versuch.z.x || marke.y !== versuch.z.y);
  const rahmen = (neueMarke ? null : bild) ?? [];
  const xs = [0, w, ...rahmen.flatMap((p) => [bx(p.x) - 24, bx(p.x) + 24])];
  const ys = [0, h, ...rahmen.flatMap((p) => [by(p.y) - 24, by(p.y) + 24])];
  const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
  const zoom = Math.max(bw / w, bh / h);
  const sicht = { x: x0 - (zoom * w - bw) / 2, y: y0 - (zoom * h - bh) / 2, w: zoom * w, h: zoom * h };
  /** Schrift wächst beim Herauszoomen mit, damit Zahlen und Eckennamen lesbar bleiben (höchstens doppelt) */
  const schrift = Math.min(zoom, 2);
  /** Eckenname außerhalb der Figur, damit er nicht auf einer Kante liegt */
  const eckenName = (t: Pt[], i: number) => {
    const mx = (bx(t[0].x) + bx(t[1].x) + bx(t[2].x)) / 3, my = (by(t[0].y) + by(t[1].y) + by(t[2].y)) / 3;
    const dx = bx(t[i].x) - mx, dy = by(t[i].y) - my, l = Math.hypot(dx, dy) || 1;
    return { x: bx(t[i].x) + (dx / l) * 16 * schrift, y: by(t[i].y) + (dy / l) * 16 * schrift + 6 * schrift, textAnchor: "middle" as const };
  };
  return (
    <>
      <Auftrag angaben={faktorOk ? <RichText text={`Der Streckfaktor ist $k = ${faktorText(runde.n, runde.d)}$.`} /> : undefined}>
        {faktorOk ? "Wo steht die Lampe Z?" : "Bestimme zuerst den Streckfaktor k."}
      </Auftrag>
      <Rueckmeldung r={r} />
    <div className="schatten-brett">
      <svg
        className="schatten-svg" style={{ "--schrift": schrift } as CSSProperties} viewBox={`${sicht.x} ${sicht.y} ${sicht.w} ${sicht.h}`} role="application" tabIndex={0}
        aria-label={`Gitter. Lampe wählen: Pfeiltasten und Eingabetaste. Fokus bei ${fokus.x} zu ${fokus.y}.`}
        onPointerDown={(e) => { druck.current = [e.clientX, e.clientY]; }} onPointerUp={klick} onKeyDown={taste}
      >
        {Array.from({ length: BREITE + 1 }, (_, x) => <line key={"v" + x} className="schatten-gitter" x1={bx(x)} y1={by(0)} x2={bx(x)} y2={by(HOEHE)} />)}
        {Array.from({ length: HOEHE + 1 }, (_, y) => <line key={"h" + y} className="schatten-gitter" x1={bx(0)} y1={by(y)} x2={bx(BREITE)} y2={by(y)} />)}
        {Array.from({ length: BREITE + 1 }, (_, x) => <text key={"tx" + x} className="schatten-zahl" x={bx(x)} y={by(0) + 5 + 12 * schrift}>{x}</text>)}
        {Array.from({ length: HOEHE + 1 }, (_, y) => <text key={"ty" + y} className="schatten-zahl" x={bx(0) - 9 * schrift} y={by(y) + 4 * schrift}>{y}</text>)}

        {bild && versuch && NAMEN.map((n, i) => (
          <line key={"s" + n} className="schatten-strahl" x1={bx(versuch.z.x)} y1={by(versuch.z.y)} x2={bx(bild[i].x)} y2={by(bild[i].y)} />
        ))}
        <polygon className="schatten-ziel" points={punkte(runde.ziel)} />
        {runde.ziel.map((_, i) => <text key={"zt" + i} className="schatten-name ziel" {...eckenName(runde.ziel, i)}>{NAMEN[i]}′</text>)}
        <polygon className="schatten-figur" points={punkte(runde.dreieck)} />
        {runde.dreieck.map((_, i) => <text key={"ft" + i} className="schatten-name" {...eckenName(runde.dreieck, i)}>{NAMEN[i]}</text>)}
        {bild && <polygon className={"schatten-bild" + (richtig ? " ok" : "")} points={punkte(bild)} />}
        {marke && !versuch?.tipp.richtig && !(versuch && versuch.z.x === marke.x && versuch.z.y === marke.y) && (
          <circle className="schatten-marke" cx={bx(marke.x)} cy={by(marke.y)} r={9} />
        )}
        {versuch && (
          <g className={"schatten-lampe" + (richtig ? " ok" : "")}>
            <circle cx={bx(versuch.z.x)} cy={by(versuch.z.y)} r={9} />
            <text x={bx(versuch.z.x) + 12} y={by(versuch.z.y) - 10}>Z</text>
          </g>
        )}
        <rect className="schatten-fokus" x={bx(fokus.x) - 12} y={by(fokus.y) - 12} width={24} height={24} rx={6} />
      </svg>
    </div>
    {!faktorOk && (
      <Knopfleiste>
        {faktorWahl().map(([n, d]) => (
          <button key={n + "/" + d} type="button" className="button" disabled={gesperrt} onClick={() => waehleFaktor(n, d)}>
            <RichText text={`$k = ${faktorText(n, d)}$`} />
          </button>
        ))}
      </Knopfleiste>
    )}
    {faktorOk && !richtig && (
      <Knopfleiste>
        <button type="button" className="button primary" disabled={gesperrt || !marke} onClick={aufstellen}>
          {marke ? `Lampe bei (${marke.x}|${marke.y}) aufstellen` : "Lampe aufstellen"}
        </button>
      </Knopfleiste>
    )}
    </>
  );
}
