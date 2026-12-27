// Hotel ohne Ende: 16 Türen sind zu sehen, darunter geht es unsichtbar weiter. Nach „Prüfen“ ziehen bei jeder Durchsage alle Gäste zugleich um; wer in ein
// Zimmer hinter 16 muss, läuft unten aus dem Bild. Beim ersten Zusammenstoß bleibt alles stehen.
import { useId, type ReactNode } from "react";
import { FARBEN, hotelErgebnis, imMuster, type HotelBrett } from "../../content/knobel/art-hotel";
import { teil, useAblauf } from "./lage";
import { Steckreihe, useReihen } from "./Steckreihe";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./hotel.css";

const TB = 44, TH = 66, X0 = 7;
const mitte = (z: number): [number, number] => (z < 1 ? [X0 - 8, 30] : [X0 + ((z - 1) % 8) * TB + TB / 2, Math.floor((z - 1) / 8) * TH + 30]);
const r2 = (x: number) => Math.round(x * 100) / 100;
/** Gast: ohne Farbe rund, Rot rund mit Haaren, Blau eckig mit Mütze */
const Kopf = ({ farbe }: { farbe: number }) => (
  <g className={`htl-kopf f${farbe}`}>
    <path className="htl-leib" d="M-12,19C-12,9 -7,7.5 0,7.5S12,9 12,19Z" />
    {farbe === 2 ? <><rect className="htl-haut" x="-8" y="-8.5" width="16" height="16" rx="3" /><path className="htl-hut" d="M-10,-5.5V-9Q-10,-13 -6,-13H6Q10,-13 10,-9V-5.5Z" /></> : <><circle className="htl-haut" r="8.6" cy="-.6" /><path className="htl-hut" d="M-9,-1C-9.6,-13 9.6,-13 9,-1C6,-7 -4,-7 -9,-1Z" /></>}
    <path className="htl-auge" d="M-3,0v.1M3,0v.1" />
  </g>
);
const Karte = ({ text }: { text: string }) => { const [wer, was, zahl] = text.split(" "); return <><span className="htl-wer">{wer}</span><span className="htl-was">{was} {zahl}</span></>; };

export default function HotelAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<HotelBrett>) {
  const spielt = !!onStand, t = useAblauf(), id = useId(), zwei = brett.reihen > 1, da = new Set(stand.faecher.flat());
  const steck = useReihen({ spielt, reihen: stand.faecher, hoechstens: stand.faecher.map(() => brett.hoechstens), setze: (faecher) => onStand?.({ art: "hotel", faecher }) });
  const ziehen = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null || da.has(stueck)) steck.ablegen(stueck, fach); });
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const k = Number(taste) - 1;
    if (!/^[1-9]$/.test(taste) || k >= brett.karten.length) return false;
    if (!da.has(k)) steck.druecke(k);
    return true;
  });
  const erg = t === null ? null : hotelErgebnis(brett, stand), schluss = erg?.farbe ?? brett.reihen - 1;
  // Film: je Farbe ein Stück Auftritt, dann jede Durchsage gleich lang; bei einem Fehler ist dort Schluss
  const zuege = erg ? erg.umzuege.slice(0, schluss + 1).flatMap((u, f) => [...(zwei ? [{ f, j: -1 }] : []), ...stand.faecher[f].slice(0, u.fehler ? u.fehler.nach + 1 : undefined).map((_, j) => ({ f, j }))]) : [];
  const weit = t === null ? 0 : t >= 1 ? zuege.length : Math.min(1, t / 0.96) * zuege.length, z = Math.floor(weit), bruch = weit - z, dran = z < zuege.length ? zuege[z] : null;
  const gaeste: ReactNode[] = [], licht = new Set<number>();
  if (!erg) { if (!zwei) for (let q = 1; q <= 16; q++) if (imMuster(brett.start, q)) { const [x, y] = mitte(q); licht.add(q); gaeste.push(<g key={q} transform={`translate(${x} ${y})`}><Kopf farbe={0} /></g>); } }
  else erg.umzuege.slice(0, schluss + 1).forEach((u, f) => {
    const fertig = !dran || dran.f > f, hier = dran?.f === f;
    if (!fertig && !hier) return;
    for (const [i, g] of u.gaeste.entries()) {
      const bis = g.length - 1, von = fertig ? bis : Math.max(0, dran!.j), nach = fertig ? bis : dran!.j + 1, [a, b] = [mitte(g[Math.min(von, bis)]), mitte(g[Math.min(nach, bis)])], [ga, gb] = [g[Math.min(von, bis)], g[Math.min(nach, bis)]];
      if (ga > 24 && gb > 24) continue;
      const w = fertig || dran!.j < 0 ? (hier && dran!.j < 0 ? 0 : 1) : teil(bruch, 0.12, 0.88), x = a[0] + (b[0] - a[0]) * w, y = a[1] + (b[1] - a[1]) * w;
      if (w === 0 || w === 1) licht.add(w ? gb : ga);
      // zwei im selben Zimmer rücken auseinander
      const doppelt = w === 1 && ((fertig && u.fehler?.was === "doppelt" && u.fehler.zimmer === gb && u.gaeste.findIndex((q) => q[q.length - 1] === gb) !== i) || (fertig && erg.beide === gb && f === 1)), erster = w === 1 && fertig && !doppelt && ((u.fehler?.was === "doppelt" && u.fehler.zimmer === gb) || (erg.beide === gb && f === 0 && !dran));
      gaeste.push(<g key={`${f}-${i}`} opacity={hier && dran!.j < 0 ? r2(Math.min(1, 0.35 + bruch * 2.2)) : undefined} transform={`translate(${r2(x + (doppelt ? 9 : erster ? -9 : 0))} ${r2(y)})`}><Kopf farbe={zwei ? f + 1 : 0} /></g>);
    }
  });
  const fehler = erg && !dran ? (erg.farbe !== undefined ? Math.max(1, erg.umzuege[erg.farbe].fehler!.zimmer) : erg.beide ?? erg.falsch?.zimmer) : undefined;
  const frei = (q: number) => !imMuster(brett.ziel, q), karte = (bei: number, nr: number) => (dran && dran.f === nr && dran.j === bei ? "jetzt" : erg?.farbe === nr && !dran && erg.umzuege[nr].fehler!.nach === bei ? "falsch" : "");
  const reihe = (nr: number) => <Steckreihe steck={steck} nr={nr} reihe={stand.faecher[nr]} spielt={spielt} ziehen={ziehen} was={`${zwei ? `${FARBEN[nr]}, ` : ""}Durchsage`} inhalt={(k) => <Karte text={brett.karten[k]} />} name={(k) => brett.karten[k]} klasse={(_, bei) => karte(bei, nr)} />;
  const tuer = Array.from({ length: 16 }, (_, i) => i + 1), wort = `Hotel ohne Ende, zu sehen sind die Zimmer 1 bis 16. ${zwei ? "Am Anfang ist es leer." : `Belegt sind am Anfang ${tuer.every((q) => imMuster(brett.start, q)) ? "alle" : tuer.filter((q) => imMuster(brett.start, q)).join(", ")}.`} Am Ende sollen frei sein: ${tuer.filter(frei).join(", ") || "keins"}.`;
  return (
    <div className={"knb knb-hotel" + (zwei ? " zwei" : "")}>
      <div className="htl-bild">
        <svg viewBox="0 0 366 144" role="img" aria-label={wort}>
          <clipPath id={id}><rect x="0" y="0" width="366" height="144" /></clipPath>
          {tuer.map((q) => { const [x, y] = mitte(q); return (
            <g key={q} className={"htl-tuer" + (licht.has(q) ? " hell" : "") + (q === fehler ? " falsch" : "")}>
              <path d={`M${x - 18},${y + 20}V${y - 16}Q${x - 18},${y - 26} ${x - 8},${y - 26}H${x + 8}Q${x + 18},${y - 26} ${x + 18},${y - 16}V${y + 20}Z`} />
              {frei(q) && <path className="htl-soll" d={`M${x - 14},${y + 16}V${y - 13}Q${x - 14},${y - 22} ${x - 5},${y - 22}H${x + 5}Q${x + 14},${y - 22} ${x + 14},${y - 13}V${y + 16}Z`} />}
              {frei(q) && !licht.has(q) && <circle className="htl-soll" cx={x} cy={y - 2} r="6.5" />}
              <text x={x} y={y + 29}>{q}</text>
            </g>); })}
          <g clipPath={`url(#${id})`}>{gaeste}</g>
          <text className="htl-weiter" x="359" y="137">…</text>
          {fehler !== undefined && (() => { const [x, y] = mitte(fehler); return <g className="htl-kreuz" transform={`translate(${x + 15} ${y - 22})`}><circle r="8" /><path d="M-3,-3l6,6M3,-3l-6,6" /></g>; })()}
        </svg>
      </div>
      <div className="htl-reihen">
        {stand.faecher.map((_, nr) => (zwei ? <div key={nr} className="htl-zeile"><span className="htl-farbe"><svg viewBox="-14 -15 28 35" aria-hidden="true"><Kopf farbe={nr + 1} /></svg>{FARBEN[nr]}</span>{reihe(nr)}</div> : <div key={nr} className="htl-zeile">{reihe(nr)}</div>))}
      </div>
      {(imSpiel || spielt || !da.size) && (
        <div className={"htl-vorrat" + (spielt || !imSpiel ? "" : " aus")} role="group" aria-label="Durchsagen">
          {brett.karten.map((text, k) => <span key={k} className="htl-fach">{!da.has(k) && <button type="button" className="knb-karte htl-karte" data-keep-enter disabled={!spielt} aria-label={`Durchsage ${text}`} {...ziehen.greife(k)} style={ziehen.stil(k)} onClick={ziehen.klick(() => steck.druecke(k))}><Karte text={text} /></button>}</span>)}
        </div>
      )}
    </div>
  );
}
