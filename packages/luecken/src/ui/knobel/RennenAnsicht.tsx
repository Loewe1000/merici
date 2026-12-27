// Rennen: je Kanal eine Bahn mit Start und Wachstum. Nach „Prüfen“ laufen die Wochen 0 bis 10 ab, die Balken wachsen, der längste füllt immer die
// Bahn, und der Streifen färbt sich nach dem Führenden (Farbe und Buchstabe, Gleichstand bleibt grau). Danach zeigt jede Woche ihre Werte:
// Streifen antippen oder darüber wischen, auch mit den Pfeiltasten.
import { useEffect, useState, type KeyboardEvent, type PointerEvent } from "react";
import { abos, aboText, falscheWoche, kanaele, type Kanal, NAMEN, rennenDarf, type RennenBrett, type RennenStand, verlauf, vorn, WOCHEN, wuchsText } from "../../content/knobel/art-rennen";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import { usePlaetze } from "./usePlaetze";
import "./rennen.css";

export default function RennenAnsicht({ brett, stand, onStand, stellen }: BrettProps<RennenBrett>) {
  const t = useAblauf(), lage = useLage(), ns = brett.starts.length, liste = kanaele(brett, stand), da = t !== null && liste.every((k) => k !== null) ? (liste as Kanal[]) : null;
  const falsch = da ? falscheWoche(brett, da) : -1, [woche, setWoche] = useState<number | null>(null), n = lage.pruefung?.n;
  useEffect(() => setWoche(null), [n, t === null]);
  const fertig = t === 1, lauf = !da ? 0 : fertig ? woche ?? (falsch >= 0 ? falsch : WOCHEN) : Math.min(WOCHEN, t! * 11.4);
  // zeigt = ganze Woche für Zahlen und Führenden; die Balken stehen in jeder Woche kurz still und wachsen dann zur nächsten
  const zeigt = Math.floor(lauf), stelle = zeigt + teil(lauf - zeigt, 0.35, 1);
  const werte = da?.map((k) => abos(k.start, k.wuchs, zeigt)), laengen = da?.map((k) => abos(k.start, k.wuchs, stelle)) ?? [], hoch = Math.max(1, ...laengen), anteil = (i: number) => laengen[i] / hoch, erster = da ? vorn(da, zeigt) : -1, soll = brett.streifen ? [...brett.streifen] : null;
  // vor dem nächsten Prüfen bleibt der Streifen des letzten Versuchs blass stehen
  const alt = !da && lage.geprueft?.art === "rennen" ? kanaele(brett, lage.geprueft as RennenStand) : null, streifen = da ? verlauf(da) : alt?.every((k) => k !== null) ? verlauf(alt as Kanal[]) : null;
  const legen = usePlaetze({
    plaetze: stand.plaetze, karten: ns + brett.wuchs.length, darf: rennenDarf(brett), onPlaetze: onStand && ((plaetze) => onStand({ art: "rennen", plaetze } satisfies RennenStand)),
    name: (k) => (k < ns ? `Start ${brett.starts[k]} Abos` : `${wuchsText(brett.wuchs[k - ns])} je Woche`), bild: (k) => (k < ns ? brett.starts[k] : wuchsText(brett.wuchs[k - ns])),
  });
  const waehle = (w: number) => setWoche(Math.max(0, Math.min(WOCHEN, w)));
  const zeige = (e: PointerEvent<HTMLElement>) => { if (!fertig || (e.type === "pointermove" && !e.buttons)) return; const r = e.currentTarget.getBoundingClientRect(); waehle(Math.floor(((e.clientX - r.left) / r.width) * (WOCHEN + 1))); };
  const taste = (e: KeyboardEvent) => { const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); waehle(zeigt + d); } };
  return (
    <div className={`knb knb-rennen k${brett.kanaele}`} style={masse(6, 6)}>
      <div className="rn-kopf" aria-hidden="true"><span>Start</span><span>jede Woche</span><span className="rn-woche">{da ? `Woche ${zeigt}` : ""}</span></div>
      <div className="rn-bahnen">
        {liste.map((_, i) => (
          <div key={i} className={`rn-bahn f${i}` + (fertig && !lage.geloest && stellen?.some(([s]) => s === i) ? " gemeldet" : "")} role="group" aria-label={`Kanal ${NAMEN[i]}`}>
            <b className="rn-name">{NAMEN[i]}</b>
            {legen.platz(2 * i, `Kanal ${NAMEN[i]}, Start`, { klasse: "rn-start" })}
            {legen.platz(2 * i + 1, `Kanal ${NAMEN[i]}, Wachstum`, { klasse: "rn-wuchs" })}
            <span className={"rn-spur" + (erster === i ? " vorn" : "")} role={werte ? "img" : undefined} aria-label={werte ? `${aboText(werte[i])} Abos in Woche ${zeigt}` : undefined}>
              {werte && <><i className="rn-balken" style={{ width: `${anteil(i) * 100}%` }} /><em style={anteil(i) < 0.45 ? { marginLeft: `${anteil(i) * 100}%` } : undefined}>{aboText(werte[i])}</em></>}
            </span>
          </div>
        ))}
      </div>
      <div className="rn-streifen">
        {soll && <Reihe name="soll" felder={soll.map((z) => NAMEN.indexOf(z))} bis={WOCHEN} />}
        <div className={"rn-eigen" + (da ? "" : " alt")}>
          <span className="rn-wort">{soll ? "ist" : "vorn"}</span>
          <div className="rn-felder tippen" role={fertig ? "slider" : undefined} tabIndex={fertig ? 0 : undefined} data-keep-enter aria-label={fertig ? "Woche ansehen" : undefined} aria-valuemin={fertig ? 0 : undefined} aria-valuemax={fertig ? WOCHEN : undefined} aria-valuenow={fertig ? zeigt : undefined}
            aria-valuetext={fertig ? `Woche ${zeigt}, ${erster < 0 ? "niemand allein" : `Kanal ${NAMEN[erster]}`} vorn` : undefined} onPointerDown={zeige} onPointerMove={zeige} onKeyDown={fertig ? taste : undefined}>
            {Array.from({ length: WOCHEN + 1 }, (_, w) => {
              const wer = streifen && (!da || fertig || w <= zeigt) ? streifen[w] : null, daneben = da && soll && wer !== null && wer !== NAMEN.indexOf(soll[w]);
              return <span key={w} className={"rn-feld" + (wer === null ? "" : ` f${wer}`) + (da && zeigt === w ? " jetzt" : "") + (daneben ? " daneben" : "")}><b>{wer === null ? "" : wer < 0 ? "=" : NAMEN[wer]}</b><small>{w}</small></span>;
            })}
          </div>
        </div>
      </div>
      <div className="rn-unten">
        <div className="rn-vorrat" role="group" aria-label="Startkarten" style={{ gridTemplateColumns: `repeat(${ns}, minmax(0, 1fr))` }}>{brett.starts.map((_, k) => legen.vorrat(k, "rn-fach"))}</div>
        <div className="rn-vorrat" role="group" aria-label="Wachstumskarten" style={{ gridTemplateColumns: `repeat(${brett.wuchs.length}, minmax(0, 1fr))` }}>{brett.wuchs.map((_, k) => legen.vorrat(ns + k, "rn-fach wuchs"))}</div>
      </div>
    </div>
  );
}

const Reihe = ({ name, felder, bis }: { name: string; felder: number[]; bis: number }) => (
  <div className="rn-eigen"><span className="rn-wort">{name}</span><div className="rn-felder soll" role="img" aria-label={`Vorn liegen sollen in den Wochen 0 bis ${bis}: ${felder.map((i) => NAMEN[i]).join(", ")}`}>{felder.map((i, w) => <span key={w} className={`rn-feld f${i}`}><b>{NAMEN[i]}</b></span>)}</div></div>
);
