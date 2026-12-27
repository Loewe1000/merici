// Form „raupen“ des Zahlenbretts: oben die Blätter mit den Raupen, darunter je Zeitpunkt eine Zeile mit − und + für jedes Blatt. Nach „Prüfen“ läuft die
// Uhr, die Raupen fressen, neben jeder Zeile steht dann, wie lange sie gedauert hat.
import type { StandVon, ZahlenBrett } from "../../content/knobel";
import { alsZahl, type Bruch } from "../../content/knobel/bruch";
import { kannRaupen, laufVon, minutenText, ordnePlan, type RaupenLauf, zeitpunkt } from "../../content/knobel/form-raupen";
import { Satz } from "./Gesetzt";
import { useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import { type Feldwahl, Stufen, useFeldwahl, Zeichnung } from "./ZahlenPult";
import "./raupen.css";

/** Rand des Blatts: halbe Höhe bei s (0 = Stiel, 1 = Spitze) */
const rand = (s: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, s)) ** 0.85) ** 0.8;
const FLAECHE = Array.from({ length: 101 }, (_, i) => i / 100).reduce<number[]>((l, s) => [...l, (l.at(-1) ?? 0) + rand(s)], []);
/** Wo steht die Fresskante, wenn noch dieser Anteil der Fläche da ist? */
const kante = (anteil: number): number => { const soll = anteil * FLAECHE.at(-1)!; const i = FLAECHE.findIndex((f) => f >= soll - 1e-9); return i < 0 ? 1 : i / 100; };

function Raupe({ x, y, g, nr, wackelt }: { x: number; y: number; g: number; nr: number; wackelt: boolean }) {
  return (
    <g className={"raupe" + (wackelt ? " frisst" : "")} style={{ animationDelay: `${nr * -0.13}s` }}>
      <g transform={`translate(${x} ${y}) scale(${g / 30})`}>
        <circle cx={25} cy={0} r={4.4} /><circle cx={19} cy={-2.4} r={5} /><circle cx={12.5} cy={-1} r={5.2} />
        <circle className="kopf" cx={5} cy={-1.4} r={6} /><circle className="auge" cx={2.8} cy={-2.8} r={1.1} /><path className="fuehler" d="M3.6 -7L1.6 -11.4M7 -7.2L8 -11.8" />
      </g>
    </g>
  );
}

/** schlafende Raupen neben dem Zeitpunkt: so viele, wie auf keinem Blatt sitzen */
const Schlafende = ({ n }: { n: number }) => <span className="schlafende" aria-hidden="true">{Array.from({ length: n }, (_, i) => (
  <svg key={i} viewBox="0 0 34 22"><g className="raupe"><circle cx={27} cy={17} r={4.2} /><circle cx={21} cy={15} r={5} /><circle cx={14.5} cy={16} r={5} /><circle className="kopf" cx={7.5} cy={15} r={6} /></g><path className="lid" d="M3.6 14.6Q5.6 16.8 7.6 14.6" /><path className="traum" d="M14 2.5H19L14 8H19" /></svg>
))}</span>;

/** Blatt mit Stiel links; anteil = so viel ist noch da. (x, y) = Mitte, l = Länge des ganzen Blatts */
function Blatt({ x, y, l, anteil, raupen, laeuft }: { x: number; y: number; l: number; anteil: number; raupen: number; laeuft: boolean }) {
  const h = l * 0.3, links = x - l / 2, k = kante(anteil), px = (s: number) => links + s * l, oben = (s: number) => y - rand(s) * h, n = 24;
  const punkte = Array.from({ length: n + 1 }, (_, i) => (i / n) * k), halb = rand(k) * h, bisse = Math.max(1, Math.round(halb / 5)), je = (2 * halb) / bisse;
  const form = `M${px(0)} ${y}${punkte.slice(1).map((s) => `L${px(s).toFixed(1)} ${oben(s).toFixed(1)}`).join("")}${k < 1 ? Array.from({ length: bisse }, () => `a${je / 2} ${je / 2} 0 0 0 0 ${je}`).join("") : ""}${[...punkte].reverse().slice(1).map((s) => `L${px(s).toFixed(1)} ${(2 * y - oben(s)).toFixed(1)}`).join("")}Z`;
  const g = Math.max(20, Math.min(34, l * 0.26)), hoch = g * 0.46, stelle = anteil <= 0 ? 0.12 : k < 1 ? k : 0.9;
  return (
    <>
      <path className="stiel" d={`M${px(0) - l * 0.09} ${y + l * 0.05}Q${px(0) - l * 0.03} ${y + 1} ${px(0.03)} ${y}`} />
      {anteil > 0 && <><path className="blatt" d={form} /><path className="ader" d={`M${px(0.03)} ${y}H${px(Math.min(k - 0.06, 0.88))}${[0.25, 0.45, 0.65].filter((s) => s < k - 0.13).map((s) => `M${px(s)} ${y}L${px(s + 0.1)} ${y - rand(s + 0.1) * h * 0.62}M${px(s)} ${y}L${px(s + 0.1)} ${y + rand(s + 0.1) * h * 0.62}`).join("")}`} /></>}
      {anteil > 0 && Array.from({ length: raupen }, (_, i) => <Raupe key={i} nr={i} wackelt={laeuft} g={g} x={px(stelle) - g * 0.12} y={y + (i - (raupen - 1) / 2) * hoch} />)}
    </>
  );
}

/** Zustand zu einer Zeit in Minuten */
function umDieZeit(lauf: RaupenLauf, minuten: number): { zeile: number; rest: number[] } {
  let zeile = 0;
  lauf.zeilen.forEach((z, i) => { if (z.dauer && alsZahl(z.von) <= minuten + 1e-9) zeile = i; });
  const z = lauf.zeilen[zeile], lang = Math.min(minuten - alsZahl(z.von), z.dauer ? alsZahl(z.dauer) : 0);
  return { zeile, rest: z.rest.map((r, i) => { const x = alsZahl(r) - (z.leer[i] ? 0 : z.werte[i] * lang); return x < 1e-6 ? 0 : x; }) };
}

function Uhr({ minuten }: { minuten: number }) {
  const w = (minuten / 60) * 2 * Math.PI, zeiger = (a: number, r: number) => `M12 12L${12 + Math.sin(a) * r} ${12 - Math.cos(a) * r}`;
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx={12} cy={12} r={10.5} /><path d={`${zeiger(w, 8)}${zeiger(w / 12, 5)}`} /></svg>;
}

/** Zettelzeile „1 2 | 2 x | 45 min“ als kleine Tabelle; bei drei Zeiten „10, 20, 30“ steht jede neben ihrer Zeile */
function Plan({ text }: { text: string }) {
  const teile = text.split(" | "), zeit = teile.pop()!, zeiten = zeit.includes(", ") ? zeit.split(", ") : null;
  if (zeiten) return <span className="plan zeiten">{teile.map((z, i) => <span key={i}>{z.split(" ").map((w, k) => <i key={k} className={w === "x" ? "weg" : undefined}>{w === "x" ? "·" : w}</i>)}<b>{zeiten[i] && <Satz text={zeiten[i]} formeln />}</b></span>)}</span>;
  return <><span className="plan">{teile.map((z, i) => <span key={i}>{z.split(" ").map((w, k) => <i key={k} className={w === "x" ? "weg" : undefined}>{w === "x" ? "·" : w}</i>)}</span>)}</span><b><Satz text={zeit.replace(/ min$/, "")} formeln />{zeit.endsWith(" min") && <small>min</small>}</b></>;
}

export default function RaupenAnsicht({ brett, stand, onStand, imSpiel, zettel }: BrettProps<ZahlenBrett>) {
  const t = useAblauf(), lage = useLage(), { blaetter, raupen } = brett.raupen!, n = blaetter.length, lauf = laufVon(brett, stand);
  const grund = useFeldwahl(brett, stand, onStand && ((neu, mit) => {
    const texte = (neu as StandVon<ZahlenBrett>).texte, i = texte.findIndex((x, k) => x !== stand.texte[k]);
    if (i >= 0 && kannRaupen(brett, stand, i, Number(texte[i]))) onStand({ art: "zahlen", texte: ordnePlan(brett, texte) }, mit);
  }));
  const kann = (um: 1 | -1, i = grund.aktiv) => !!onStand && kannRaupen(brett, stand, i, Number(stand.texte[i]) + um), wahl: Feldwahl = { ...grund, kann, schritt: (um, i = grund.aktiv) => { if (kann(um, i)) grund.schritt(um, i); } };
  const zeigt = !!onStand || !!imSpiel, aus = !onStand, laeuft = t !== null && t < 1, ende = alsZahl(lauf.ende), minuten = t === null ? 0 : Math.min(1, t / 0.94) * ende, jetzt = umDieZeit(lauf, minuten);
  // Dauern gehören zum zuletzt geprüften Plan und werden grau, sobald sich etwas ändert
  const geprueft = t === null ? lage.geprueft : stand, alt = t === null && lage.alt, fertig = geprueft ? laufVon(brett, geprueft) : null;
  const dauer = (z: number): Bruch | null => { const d = fertig?.zeilen[z]?.dauer ?? null; return d && (t === null || minuten >= alsZahl(fertig!.zeilen[z].von) + alsZahl(d) - 1e-6) ? d : null; };
  const groesste = Math.max(...blaetter), zeile = t === null ? 0 : jetzt.zeile, sitzen = lauf.zeilen[zeile].werte, schlaf = raupen - lauf.zeilen[0].werte.reduce((a, b) => a + b, 0);
  return (
    <div className="knb knb-mitpult knb-raupen" style={{ "--blaetter": n } as React.CSSProperties}>
      <div className="knb-blattreihe">
        {blaetter.map((b, i) => {
          const leer = t !== null && jetzt.rest[i] === 0, wann = lauf.weg[i];
          return (
            <div key={i} className="knb-blattplatz">
              <Zeichnung lesen={86} start={{ b: 118, h: 76 }} name={`Blatt ${i + 1}: eine Raupe allein frisst ${b} Minuten daran. ${leer ? "Leer" : `${sitzen[i]} ${sitzen[i] === 1 ? "Raupe" : "Raupen"}`}`}>
                {({ b: w, h }) => { const l = Math.min(w * 0.8, h * 1.55) * Math.sqrt(b / groesste) ** 0.8; return <Blatt x={w / 2 - l * 0.015} y={h / 2} l={l} anteil={t === null ? 1 : jetzt.rest[i] / b} raupen={sitzen[i]} laeuft={laeuft} />; }}
              </Zeichnung>
              <span className="minuten"><b>{b}</b> Minuten</span>
              <span className="leer">{leer && wann && <Satz text={`leer nach ${minutenText(wann)}`} formeln />}</span>
            </div>
          );
        })}
      </div>
      <div className="knb-raupenplan">
        {lauf.zeilen.map((z, r) => {
          const fressen = z.werte.reduce((a, w, i) => a + (z.leer[i] ? 0 : w), 0), schlafen = raupen - fressen, d = dauer(r), alleLeer = z.leer.every(Boolean);
          return (
            <div key={r} className={"zeitpunkt" + (z.art === "zu" ? " zu" : "") + (laeuft && r === jetzt.zeile ? " dran" : "")} role="group" aria-label={zeitpunkt(r)}>
              <div className="kopf"><b>{zeitpunkt(r)}</b><span>{z.art === "zu" ? (alleLeer ? "alles weg" : "") : !schlafen ? "alle fressen" : <><span className="visually-hidden">{schlafen}</span><Schlafende n={schlafen} /><span className="wort">{schlafen === 1 ? "schläft" : "schlafen"}</span></>}</span><em className={alt ? "alt" : ""}>{d && <Satz text={`${minutenText(d)} min`} formeln />}</em></div>
              <div className="werte">{z.werte.map((w, i) => (
                z.leer[i] || z.art === "zu" ? <span key={i} className="nichts">{z.leer[i] ? "leer" : ""}</span>
                  : <Stufen key={i} name={`${zeitpunkt(r)}, Blatt ${i + 1}`} wahl={wahl} feld={r * n + i} zeigt={zeigt} aus={aus}><b className={w ? "" : "null"}>{w}</b></Stufen>
              ))}</div>
            </div>
          );
        })}
      </div>
      <div className="knb-raupenfuss">
        <div className="uhr" role="img" aria-label={t === null ? "Die Uhr steht auf 0" : `Die Uhr zeigt ${minutenText(lauf.ende)} Minuten`}><Uhr minuten={minuten} /><b>{t === null ? "0" : laeuft && t < 0.94 ? Math.floor(minuten) : <Satz text={minutenText(lauf.ende)} formeln />}</b><small>min</small>{t === null && schlaf === raupen && <span className="visually-hidden">Noch sitzt keine Raupe auf einem Blatt.</span>}</div>
        {zettel && <div className="knb-raupenzettel" role="group" aria-label={zettel.titel}><span className="knb-notiztitel">{zettel.titel}</span><ol>{[...zettel.zeilen].reverse().slice(0, 3).map((x, i) => <li key={zettel.zeilen.length - i}><Plan text={x} /></li>)}</ol></div>}
      </div>
    </div>
  );
}
