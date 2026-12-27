// Ansicht der Brettart „histogramm“: über jeder Stunde ihre Punkte, senkrechte Grenzen fassen Stunden zusammen. Punkte und Säulen haben denselben
// Maßstab: Eine Säule ist so hoch, wie die Punkte in ihr im Mittel gestapelt sind. Säulen erscheinen erst nach „Prüfen“, eine Linie springt von Dach
// zu Dach und bleibt an der ersten falschen stehen. Nach dem Lösen kurz: dieselben Daten in vier gleich breiten Säulen.
import { useRef, useState } from "react";
import { ersteFalsche, hoehe, hoeheText, type HistogrammBrett, mitGrenze, ohneGrenze, saeulenVon, WO } from "../../content/knobel/art-histogramm";
import { FUSS, MitFuss } from "./EbenenTeile";
import { type Stelle, useFinger } from "./finger";
import { teil, useAblauf, useLage } from "./lage";
import { Schieber } from "./Schieber";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./histogramm.css";

const B = 366, RAND = 11, KOPF = 24, UNTEN = 40;
interface Griff { bild: number; x: number }

export default function HistogrammAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<HistogrammBrett>) {
  const { daten, bilder } = brett, n = daten.length, spielt = !!onStand, t = useAblauf(), { ablauf } = useLage(), zwei = bilder.length > 1, hoch = Math.max(...daten), feld = zwei ? 92 : 196, einheit = Math.min(zwei ? 20 : 44, feld / hoch), r = Math.min(zwei ? 6 : 7.5, einheit / 2 - 0.8), schritt = (B - 2 * RAND) / n;
  const teilHoehe = KOPF + feld + UNTEN, H = teilHoehe * bilder.length, X = (h: number) => RAND + h * schritt, [wahl, setWahl] = useState<Griff | null>(null), zug = useRef<(Griff & { neu: boolean; vorher: boolean; bewegt: boolean }) | null>(null);
  const da = wahl && spielt && stand.grenzen[wahl.bild]?.includes(wahl.x) ? wahl : null;
  const gib = (bild: number, g: number[], mit = false) => onStand?.({ art: "histogramm", grenzen: stand.grenzen.map((h, i) => (i === bild ? g : h)) }, mit);
  /** Grenze x nach y schieben, nie über eine andere hinweg */
  const ziel = (bild: number, x: number, y: number) => { const g = ohneGrenze(stand.grenzen[bild], x), lo = Math.max(0, ...g.filter((q) => q < x)) + 1, hi = Math.min(n, ...g.filter((q) => q > x)) - 1; return Math.max(lo, Math.min(hi, y)); };
  const schiebe = (bild: number, x: number, y: number, mit = false) => { const z = ziel(bild, x, y); if (z !== x) { gib(bild, mitGrenze(ohneGrenze(stand.grenzen[bild], x), z), mit); setWahl({ bild, x: z }); } return z; };
  const naechste = (p: Stelle) => Math.max(1, Math.min(n - 1, Math.round((p.x - RAND) / schritt)));
  const { svg, griff } = useFinger(spielt, {
    runter: (p) => {
      const bild = Math.max(0, Math.min(bilder.length - 1, Math.floor(p.y / teilHoehe))), g = stand.grenzen[bild], x = naechste(p), nah = [...g].sort((a, b) => Math.abs(X(a) - p.x) - Math.abs(X(b) - p.x))[0], voll = g.length >= (bilder[bild].saeulen ?? 99) - 1;
      if (nah !== undefined && Math.abs(X(nah) - p.x) <= Math.max(schritt * 0.6, 15 * p.je)) { zug.current = { bild, x: nah, neu: false, vorher: da?.bild === bild && da.x === nah, bewegt: false }; setWahl({ bild, x: nah }); return; }
      // alle Grenzen gesetzt: die nächste rückt hierher
      if (voll) { if (nah !== undefined) zug.current = { bild, x: schiebe(bild, nah, x), neu: true, vorher: false, bewegt: true }; return; }
      gib(bild, mitGrenze(g, x)); setWahl({ bild, x }); zug.current = { bild, x, neu: true, vorher: false, bewegt: true };
    },
    fahr: (p) => { const z = zug.current; if (!z || !p.weit) return; const x = schiebe(z.bild, z.x, naechste(p), z.bewegt); if (x !== z.x) { z.x = x; z.bewegt = true; } },
    hoch: (p) => { const z = zug.current; zug.current = null; if (z && !p.weit && !z.neu && z.vorher) { gib(z.bild, ohneGrenze(stand.grenzen[z.bild], z.x)); setWahl(null); } },
    ab: () => { zug.current = null; },
  });
  useTasten(spielt, (taste) => {
    const bild = da?.bild ?? 0, g = stand.grenzen[bild];
    if (taste === "ArrowLeft" || taste === "ArrowRight") { if (da) schiebe(bild, da.x, da.x + (taste === "ArrowLeft" ? -1 : 1)); return !!da; }
    if (taste === "Delete" || taste === "Backspace") { if (da) { gib(bild, ohneGrenze(g, da.x)); setWahl(null); } return !!da; }
    if (taste === "+" && g.length < (bilder[bild].saeulen ?? 99) - 1) { const breit = saeulenVon(daten, g).sort((a, b) => b.bis - b.von - (a.bis - a.von))[0], x = (breit.von + breit.bis) >> 1; if (x > breit.von) { gib(bild, mitGrenze(g, x)); setWahl({ bild, x }); } return true; }
    if ((taste === "ArrowUp" || taste === "ArrowDown") && zwei) { const b = taste === "ArrowUp" ? 0 : 1; if (stand.grenzen[b].length) setWahl({ bild: b, x: stand.grenzen[b][0] }); return true; }
    return false;
  });
  const alle = bilder.map((bild, i) => { const s = saeulenVon(daten, stand.grenzen[i]); return { s, falsch: ersteFalsche(bild.richtung, s) }; }), gut = alle.every((x) => x.falsch < 0);
  // eigene Säulen, bei richtiger Lösung danach kurz vier gleich breite
  const eigen = t === null ? 0 : gut ? Math.min(1, t / 0.55) : Math.min(1, t / 0.85), gleich = t === null || !gut || ablauf?.status === "mehr" ? 0 : teil(t, 0.6, 0.68) - teil(t, 0.92, 1), vier = saeulenVon(daten, [n / 4, n / 2, (3 * n) / 4]);
  const zeichne = (i: number) => {
    const { s, falsch } = alle[i], lokal = Math.max(0, Math.min(1, eigen * bilder.length - i)), m = s.length, boden = KOPF + feld, dach = (x: number) => boden - x * einheit, auf = (j: number) => teil(lokal, (j / m) * 0.9, ((j + 0.8) / m) * 0.9 + 0.02);
    const bis = falsch < 0 ? m - 1 : falsch, weit = Math.max(0, Math.min(bis, lokal * m - 0.9)), mitte = (j: number) => ({ x: (X(s[j].von) + X(s[j].bis)) / 2, y: dach(hoehe(s[j])) }), ganz = Math.floor(weit), rest = weit - ganz;
    const punkte = lokal > 0 && m > 1 ? [...s.slice(0, ganz + 1).map((_, j) => mitte(j)), ...(rest > 0 ? [{ x: mitte(ganz).x + (mitte(ganz + 1).x - mitte(ganz).x) * rest, y: mitte(ganz).y + (mitte(ganz + 1).y - mitte(ganz).y) * rest }] : [])] : [];
    // Zahlen auf den Dächern; wo zwei zu eng stehen, rückt die rechte höher. Reicht die Säule bis an die Überschrift, steht die Zahl darin
    const schild = s.reduce<{ x: number; y: number; b: number }[]>((l, x, j) => { const b = hoeheText(x).length * 7.6 + 5, p = { x: Math.max(RAND + b / 2, Math.min(B - RAND - b / 2, mitte(j).x)), y: mitte(j).y < KOPF + 16 && mitte(j).x < 170 ? mitte(j).y + 12 : Math.min(boden - 9, mitte(j).y - 11), b }; for (let k = 0; k < 3; k++) for (const q of l) if (Math.abs(q.x - p.x) < (q.b + b) / 2 + 1 && Math.abs(q.y - p.y) < 17.5) p.y = q.y - 18; return [...l, p]; }, []);
    const soll = bilder[i].saeulen, zeichen = { auf: "M0 11L11 0M3 0H11V8", ab: "M0 0L11 11M11 3V11H3", gleich: "M0 3H12M0 8H12" }[bilder[i].richtung];
    return (
      <g key={i} transform={`translate(0 ${i * teilHoehe})`}>
        <path className="richtung" d={zeichen} transform="translate(8 4)" /><text className="titel" x={27} y={11} style={{ opacity: 1 - gleich }}>{zwei ? `${WO[i]}: ${m} von ${soll} Säulen` : `Säulen: ${m}${soll ? ` von ${soll}` : ""}`}</text>
        {gleich > 0 && <text className="titel vier" x={B - 8} y={11} style={{ opacity: gleich }}>vier gleich breite Säulen</text>}
        {daten.map((z, h) => Array.from({ length: z }, (_, k) => <circle key={`${h}.${k}`} className="punkt" cx={X(h + 0.5)} cy={boden - (k + 0.5) * einheit} r={r} />))}
        {t !== null && <g style={{ opacity: 1 - gleich }}>
          {s.map((x, j) => auf(j) > 0 && <rect key={j} className={"saeule" + (j === falsch && lokal === 1 ? " falsch" : "")} x={X(x.von)} width={X(x.bis) - X(x.von)} y={boden - hoehe(x) * einheit * auf(j)} height={hoehe(x) * einheit * auf(j)} />)}
          {punkte.length > 1 && <polyline className="sprung" points={punkte.map((p) => `${p.x},${p.y}`).join(" ")} />}
          {s.map((x, j) => auf(j) === 1 && <g key={j} className={"schild" + (j === falsch && lokal === 1 ? " falsch" : "")}><rect x={schild[j].x - schild[j].b / 2} y={schild[j].y - 8} width={schild[j].b} height={16} rx={4} /><text className="hoehe" x={schild[j].x} y={schild[j].y + 0.5}>{hoeheText(x)}</text></g>)}
          {falsch >= 0 && lokal === 1 && <g className="kreuz" transform={`translate(${schild[falsch].x} ${schild[falsch].y - 17})`}><circle r={8} /><path d="M-5 -5L5 5M5 -5L-5 5" /></g>}
        </g>}
        {gleich > 0 && <g style={{ opacity: gleich }}>{vier.map((x) => <g key={x.von}><rect className="saeule vier" x={X(x.von)} width={X(x.bis) - X(x.von)} y={dach(hoehe(x))} height={hoehe(x) * einheit} /><rect className="tafel" x={(X(x.von) + X(x.bis)) / 2 - hoeheText(x).length * 3.8 - 2.5} y={dach(hoehe(x)) - 19} width={hoeheText(x).length * 7.6 + 5} height={16} rx={4} /><text className="hoehe" x={(X(x.von) + X(x.bis)) / 2} y={dach(hoehe(x)) - 10.5}>{hoeheText(x)}</text></g>)}</g>}
        <path className="achse" d={`M${X(0)} ${boden}H${X(n)}${Array.from({ length: n + 1 }, (_, h) => `M${X(h)} ${boden}v4`).join("")}`} />
        {Array.from({ length: n / 2 + 1 }, (_, h) => <text key={h} className="stunde" x={X(2 * h)} y={boden + 12}>{2 * h}</text>)}
        <path className="rand" d={`M${X(0)} ${KOPF - 4}V${boden}M${X(n)} ${KOPF - 4}V${boden}`} />
        <g style={{ opacity: 1 - gleich }}>{stand.grenzen[i].map((x) => <g key={x} className={"grenze" + (da?.bild === i && da.x === x ? " an" : "")}><path d={`M${X(x)} ${KOPF - 4}V${boden + 5}M${X(x)} ${boden + 19}V${boden + 25}`} /><rect x={X(x) - 8.5} y={boden + 21} width={17} height={13} rx={4} /><path className="rillen" d={`M${X(x) - 2.5} ${boden + 24.5}v6M${X(x) + 2.5} ${boden + 24.5}v6`} /></g>)}</g>
      </g>
    );
  };
  const wort = da ? `${zwei ? (da.bild ? "unten " : "oben ") : ""}bei ${da.x}` : "", kann = (um: 1 | -1) => (da && ziel(da.bild, da.x, da.x + um) !== da.x ? () => { schiebe(da.bild, da.x, da.x + um); } : null);
  return (
    <div className="knb knb-histogramm" style={masse(B / 40, H / 40, spielt || imSpiel ? FUSS : 0)}>
      <MitFuss klasse="hgr" spielt={spielt} feld={
        <svg ref={svg} className="knb-svg" viewBox={`0 0 ${B} ${H}`} role={spielt ? "application" : "img"} aria-label={`Punkte je Stunde: ${daten.join(", ")}. ${stand.grenzen.map((g, i) => `${zwei ? WO[i] : "Grenzen"} ${g.length ? `bei ${g.join(", ")}` : "keine Grenze"}`).join(". ")}. Plus setzt eine Grenze, Pfeile verschieben sie.`} {...griff}>{bilder.map((_, i) => zeichne(i))}</svg>}
        mehr={da ? <Schieber name={`Grenze ${wort}`} links={kann(-1)} rechts={kann(1)} weg={() => { gib(da.bild, ohneGrenze(stand.grenzen[da.bild], da.x)); setWahl(null); }}>{wort}</Schieber> : <p className="knb-noch">Tippen setzt eine Grenze, Ziehen verschiebt sie.</p>} />
    </div>
  );
}
