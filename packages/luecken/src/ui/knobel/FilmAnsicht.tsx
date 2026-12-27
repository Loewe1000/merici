// Form „film“ des Zahlenbretts: ein Foto je Jahr, die umrandeten sollen blitzen. Nach „Prüfen“ läuft der Film Foto für Foto, bei einem Vielfachen blitzt
// es und „4-mal“ steht im Bild. Vorher steht nur das Alter des Kindes unter den Fotos.
import { Lock } from "lucide-react";
import type { ZahlenBrett } from "../../content/knobel";
import { feldZahl, imBereich } from "../../content/knobel/brett";
import { blitze } from "../../content/knobel/form-film";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { useFeldwahl, Zeichnung, Zettel, Ziffernpult } from "./ZahlenPult";
import "./film.css";

/** Kopf und Schultern, unten Mitte bei (x, y), Höhe g */
function Mensch({ wer, x, y, g }: { wer: string; x: number; y: number; g: number }) {
  return (
    <g className={`mensch ${wer.toLowerCase()}`} transform={`translate(${x} ${y}) scale(${g / 40})`}>
      {wer === "Mutter" && <path className="haar hinten" d="M-11 -14C-14 -27 -11 -39 0 -39C11 -39 14 -27 11 -14Z" />}
      <path className="leib" d="M-15 0C-15 -10 -9 -14 0 -14C9 -14 15 -10 15 0Z" /><circle className="kopf" cx={0} cy={-24} r={9.5} />
      {wer === "Mutter" ? <path className="haar" d="M-9.6 -25C-8 -34 6 -36 9.6 -25C4 -27 -2 -29 -4 -31C-5 -28 -7 -26 -9.6 -25Z" />
        : wer === "Opa" ? <><path className="haar" d="M-9.8 -26C-11.5 -26 -12 -21 -9 -19ZM9.8 -26C11.5 -26 12 -21 9 -19Z" /><path className="haar" d="M-7.6 -19.6C-5 -21 5 -21 7.6 -19.6C6 -12 -6 -12 -7.6 -19.6Z" /><path className="brille" d="M-6.4 -26h5v3.6h-5zM1.4 -26h5v3.6h-5zM-1.4 -25h2.8" /></>
          : <path className="haar" d="M-9.6 -24C-10 -36 10 -36 9.6 -24C5 -30 -4 -30 -9.6 -24ZM0 -33L2 -38L4 -32Z" />}
    </g>
  );
}
const STERN = Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 0.62 : 1, a = (i * Math.PI) / 12; return `${i ? "L" : "M"}${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`; }).join("") + "Z";

export default function FilmAnsicht({ brett, stand, onStand, imSpiel, zettel, formeln }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), wahl = useFeldwahl(brett, stand, onStand), { fotos, ringe } = brett.film!, zwei = ringe.length > 1;
  const kind = feldZahl(stand.texte[0]), k = imBereich(brett.felder[0], kind) || brett.felder[0].fest ? kind : null, zeigt = !!onStand || !!imSpiel;
  // Blitze gehören zum zuletzt geprüften Versuch und werden blass, sobald sich etwas ändert
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, wie = geprueft ? blitze(brett, geprueft) : null, dran = t === null ? fotos : Math.min(fotos, (t / 0.95) * fotos);
  const personen = brett.felder.slice(1).map((f) => f.name), name = brett.felder[wahl.aktiv]?.titel ?? "";
  return (
    <div className="knb knb-mitpult knb-film">
      <Zeichnung lesen={zwei ? 190 : 150} start={{ b: 366, h: zwei ? 190 : 142 }} klasse="knb-streifen" name={`Film mit ${fotos} Fotos. ${ringe.map((r, i) => `Umrandet${zwei ? ` ${i ? "unten" : "oben"}` : ""}: ${r.join(", ")}`).join(". ")}.${wie && t !== null ? ` Blitze: ${wie.map((r, i) => `${zwei ? `${i ? "unten" : "oben"} ` : ""}${r.flatMap((m, j) => (m ? [j + 1] : [])).join(", ") || "keine"}`).join("; ")}.` : ""}`}>
        {({ b, h }) => {
          const luecke = 4, unten = 19, verh = zwei ? 1.62 : 1.12, passt = (z: number) => { const k = Math.ceil(fotos / z); return Math.min((b - 6 - luecke * (k - 1)) / k, ((h - (z - 1) * 8) / z - unten - 8) / verh, 116); };
          const reihen = passt(2) > passt(1) * 1.05 ? 2 : 1, je = Math.ceil(fotos / reihen);
          const s = passt(reihen), bild = s * verh, hoch = bild + unten + 8, x0 = (b - je * s - (je - 1) * luecke) / 2, y0 = (h - reihen * hoch - (reihen - 1) * 8) / 2;
          return Array.from({ length: fotos }, (_, i) => {
            const r = Math.floor(i / je), x = x0 + (i - r * je) * (s + luecke), y = y0 + r * (hoch + 8) + 4, alter = k === null ? null : k + i, blitzt = wie !== null && i < dran, jung = t !== null && t < 1 && dran - i < 1;
            const zelle = bild / personen.length, groesse = Math.max(11, Math.min(20, s * 0.27)), nr = Math.max(10.5, groesse * 0.82);
            return (
              <g key={i} className={"foto" + (jung && blitzt ? " dran" : "")}>
                <rect className="papier" x={x} y={y - 4} width={s} height={bild + 8} rx={s * 0.08} />
                {personen.map((wer, p) => {
                  const oben = y + p * zelle, g = zwei ? zelle * 0.92 : zelle * 0.86, soll = ringe[p].includes(i + 1), mal = blitzt ? wie![p][i] : 0;
                  return (
                    <g key={p}>
                      <rect className="grund" x={x + 3} y={oben + 0.5} width={s - 6} height={zelle - 1} rx={s * 0.05} />
                      {mal > 0 && <path className={"blitz" + (alt ? " alt" : "") + (jung ? " neu" : "")} d={STERN} transform={`translate(${x + s / 2} ${oben + zelle * 0.46}) scale(${Math.min(s * 0.5, zelle * 0.62)})`} />}
                      {zwei ? <Mensch wer={wer} x={x + s * 0.5} y={oben + zelle - 0.5} g={g} /> : <><Mensch wer={wer} x={x + s * 0.6} y={oben + zelle - 0.5} g={g} /><Mensch wer="Kind" x={x + s * 0.27} y={oben + zelle - 0.5} g={zelle * (0.44 + 0.012 * Math.min(i, 14))} /></>}
                      {soll && <rect className="ring" x={x + 1.5} y={oben + (p ? 1.5 : -1)} width={s - 3} height={zelle - (zwei ? 1.5 : -2)} rx={s * 0.09} />}
                      {mal > 0 && <g className={"mal" + (alt ? " alt" : "")}><rect x={x + s / 2 - groesse * 1.5} y={oben + zelle - groesse * 1.3} width={groesse * 3} height={groesse * 1.3} rx={groesse * 0.4} /><text x={x + s / 2} y={oben + zelle - groesse * 0.34} fontSize={mal > 9 ? groesse * 0.84 : groesse} textAnchor="middle">{mal}-mal</text></g>}
                    </g>
                  );
                })}
                <rect className="schild" x={x + 2} y={y - 1} width={nr * (i > 8 ? 1.6 : 1.1)} height={nr * 1.2} rx={3} /><text className="nr" x={x + 2 + nr * (i > 8 ? 0.8 : 0.55)} y={y - 1 + nr * 0.96} fontSize={nr} textAnchor="middle">{i + 1}</text>
                <text className={"alter" + (alter === null ? " offen" : "")} x={x + s / 2} y={y + bild + 4 + unten * 0.78} fontSize={Math.max(14, Math.min(19, s * 0.3))} textAnchor="middle">{alter ?? "?"}</text>
              </g>
            );
          });
        }}
      </Zeichnung>
      <p className="knb-filmzeile">Unter den Fotos: das Alter des Kindes</p>
      <div className="knb-filmfelder" role="group" aria-label="Alter auf Foto 1">
        <span className="wann">Auf Foto 1</span>
        {brett.felder.map((f, i) => {
          const inhalt = <><svg viewBox="-17 -40 34 41" aria-hidden="true"><Mensch wer={f.name} x={0} y={0} g={f.name === "Kind" ? 32 : 40} /></svg><span className="wer">{f.titel}</span><b className={stand.texte[i] ? "" : "leer"}>{stand.texte[i] || "?"}</b></>, sagt = `${f.titel} auf Foto 1: ${stand.texte[i] ? `${stand.texte[i]} Jahre` : "leer"}`;
          return f.fest !== undefined || !onStand
            ? <span key={i} className={"knb-filmfeld" + (f.fest !== undefined ? " fest" : "")} role="img" aria-label={sagt + (f.fest !== undefined ? ", fest" : "")}>{inhalt}{f.fest !== undefined && <Lock aria-hidden="true" />}</span>
            : <button key={i} type="button" className={"knb-filmfeld" + (i === wahl.aktiv ? " aktiv" : "")} aria-pressed={i === wahl.aktiv} aria-label={sagt} onClick={() => wahl.waehle(i)} data-keep-enter>{inhalt}</button>;
        })}
      </div>
      {zeigt && <Ziffernpult wahl={wahl} aus={!onStand} name={name} />}
      {zettel && <Zettel zettel={zettel} formeln={formeln} reihen={2} />}
    </div>
  );
}
