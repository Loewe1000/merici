// Ansicht der Brettart „muenzdieb“: oben der Alarmkasten mit den Kennwerten von vorher, darunter der Zahlenstrahl mit den Goldstücken und zwei Reihen
// Knöpfe zum Stehlen. Nach „Prüfen“ fährt ein Lichtstrahl über den Strahl, die Zeiger wandern an ihre neue Stelle, die Lampe antwortet.
import { komma2, kennwerte, mittelGleich, mittelVon, restVon, type MuenzdiebBrett, zweiterGleich, zweiterVon } from "../../content/knobel/art-muenzdieb";
import { SvgTerm } from "./Gesetzt";
import { teil, useAblauf } from "./lage";
import { masse, type BrettProps } from "./typen";
import { useTasten } from "./useZiehen";
import "./muenzdieb.css";
import "./ebenenteile.css";

const B = 366, KASTEN = 70, FUSS = 34, R = 8.6;

export default function MuenzdiebAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<MuenzdiebBrett>) {
  const { stuecke, zweiter } = brett, spielt = !!onStand, t = useAblauf(), n = stand.weg.filter(Boolean).length, je = Math.ceil(stuecke.length / 2);
  const hoechste = Math.max(...stuecke) + 1, schritt = (B - 22) / hoechste, X = (g: number) => 11 + g * schritt;
  const stapel = stuecke.map((g, i) => stuecke.slice(0, i).filter((h) => h === g).length), hoch = Math.max(...stapel) + 1;
  // Höhen: Kasten, Platz für den Medianzeiger, Münzstapel, Achse mit Zahlen, Zeiger darunter, zwei Reihen Knöpfe
  const achse = KASTEN + 24 + Math.max(3, hoch) * 2 * R, knoepfe = achse + (zweiter === "median" ? 50 : 60), H = knoepfe + 108;
  const alt = kennwerte(stuecke), rest = restVon(brett, stand), neu = rest.length ? kennwerte(rest) : alt, zeigt = t !== null && rest.length > 0;
  // bleibt alles gleich, antwortet die Lampe gleich nach dem Licht
  const mGut = mittelGleich(alt, neu), zGut = zweiterGleich(zweiter, alt, neu), ab = mGut && zGut ? 0.5 : 0.8, licht = t === null || t >= 0.4 ? null : t / 0.4, weit = zeigt ? teil(t, 0.42, 0.78) : 0, fertig = zeigt && t >= ab, zuckt = zeigt && t > 0.8 && t < 1 ? 0.35 + 0.65 * Math.abs(Math.cos((t - 0.8) * 47)) : 1;
  const m = mittelVon(alt) + (mittelVon(neu) - mittelVon(alt)) * weit, z = zweiterVon(zweiter, alt) + (zweiterVon(zweiter, neu) - zweiterVon(zweiter, alt)) * weit, s = Math.sqrt(zweiter === "varianz" ? z : 0), sAlt = Math.sqrt(zweiter === "varianz" ? zweiterVon(zweiter, alt) : 0), rand = [Math.min(m - s, mittelVon(alt) - sAlt), Math.max(m + s, mittelVon(alt) + sAlt)], rechts = X(rand[1]) + 66 < B;
  const nimm = (i: number) => onStand?.({ art: "muenzdieb", weg: stand.weg.map((f, j) => (j === i ? 1 - f : f)) });
  useTasten(spielt, (taste) => { const i = "1234567890".indexOf(taste); if (i < 0 || i >= stuecke.length) return false; nimm(i); return true; });
  const einheit = (x: number, art: number) => `${komma2(x)}${art && zweiter === "varianz" ? "" : " g"}`;
  const werte = [["Mittelwert", mittelVon(alt), mittelVon(neu), mGut], [zweiter === "median" ? "Median" : "Varianz", zweiterVon(zweiter, alt), zweiterVon(zweiter, neu), zGut]] as const;
  const still = mGut && zGut, da = zeigt && t >= ab - 0.02;
  return (
    <div className="knb knb-muenzdieb" style={masse(B / 40, H / 40, spielt || imSpiel ? FUSS : 0)}>
      <div className="mzd-feld">
        <svg className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Goldstücke in Gramm: ${stuecke.join(", ")}. Vorher ${werte.map(([w, a], i) => `${w} ${einheit(a, i)}`).join(", ")}.${da ? ` Jetzt ${werte.map(([w, , x], i) => `${w} ${einheit(x, i)}`).join(", ")}.` : ""}`}>
          {/* Alarmkasten */}
          <rect className="kasten" x={1} y={1} width={B - 2} height={KASTEN - 8} rx={9} />
          <g transform="translate(30 31)" className={"lampe" + (fertig ? (still ? " still" : " laut") : "")}><path className="fuss" d="M-13 14H13V19H-13Z" /><path className="glas" d="M-10 14V2A10 10 0 0 1 10 2V14Z" />{fertig && (still ? <path className="zeichen" d="M-4.6 4L-1.2 7.6L5 -.4" /> : <><path className="zeichen" d="M0 -2.4V4.6M0 8.4V8.6" /><path className="strahlen" d="M-15 -4L-20 -7M15 -4L20 -7M0 -13V-18" /></>)}</g>
          <g className="tafel"><text className="kopf" x={208} y={13}>vorher</text>{da && <text className="kopf" x={296} y={13}>jetzt</text>}
            {werte.map(([wort, a, x, gut], i) => <g key={wort} transform={`translate(0 ${30 + i * 20})`}><text className="wort" x={64}>{wort}</text><SvgTerm text={einheit(a, i)} x={208} y={1.2} g={16} />
              {da && <><SvgTerm text={einheit(x, i)} x={296} y={1.2} g={16} klasse={gut ? "" : "falsch"} /><path className={gut ? "ja" : "nein"} d={gut ? "M339 0L343 4.4L350.5 -5" : "M340 -5L350 5M350 -5L340 5"} /></>}</g>)}
          </g>
          {/* Zahlenstrahl */}
          <path className="achse" d={`M4 ${achse}H${B - 4}M${B - 10} ${achse - 4.5}L${B - 3} ${achse}L${B - 10} ${achse + 4.5}`} />
          {Array.from({ length: hoechste }, (_, g) => <g key={g}><path className="achse" d={`M${X(g)} ${achse - 3}V${achse + 3}`} /><text className="zahl" x={X(g)} y={achse + 13}>{g}</text></g>)}
          {stuecke.map((g, i) => <g key={i} transform={`translate(${X(g)} ${achse - R - stapel[i] * 2 * R})`} className={"stueck" + (stand.weg[i] ? " weg" : "")}><circle r={R - 0.9} />{!stand.weg[i] && <circle className="rand" r={R - 3.4} />}</g>)}
          {licht !== null && <path className="licht" d={`M${X(0) + licht * (B - 22)} ${KASTEN - 7}L${X(0) + licht * (B - 22) - 17} ${achse}H${X(0) + licht * (B - 22) + 17}Z`} />}
          {/* Zeiger: vorher gestrichelt, jetzt gefüllt */}
          <g className="zeiger alt"><path d={`M${X(mittelVon(alt))} ${achse + 22}l6.5 11h-13z`} />{zweiter === "median" ? <path d={`M${X(alt.median2 / 2)} ${achse}V${KASTEN + 14}`} /> : <path d={`M${X(mittelVon(alt) - sAlt)} ${achse + 40}V${achse + 52}M${X(mittelVon(alt) + sAlt)} ${achse + 40}V${achse + 52}M${X(mittelVon(alt) - sAlt)} ${achse + 46}H${X(mittelVon(alt) + sAlt)}`} />}</g>
          <g className={"zeiger" + (fertig && !mGut ? " falsch" : "")} style={{ opacity: mGut ? 1 : zuckt }}><path d={`M${X(m)} ${achse + 22}l6.5 11h-13z`} /><text x={X(m) + (X(m) > B - 90 ? -12 : 12)} y={achse + 29} style={{ textAnchor: X(m) > B - 90 ? "end" : "start" }}>Mittelwert</text></g>
          <g className={"zeiger zwei" + (fertig && !zGut ? " falsch" : "")} style={{ opacity: zGut || !mGut ? 1 : zuckt }}>{zweiter === "median"
            ? <><path d={`M${X(z)} ${achse}V${KASTEN + 14}`} /><text x={X(z) + 6} y={KASTEN + 11}>Median</text></>
            : <><path d={`M${X(m - s)} ${achse + 46}H${X(m + s)}M${X(m - s)} ${achse + 41}v10M${X(m + s)} ${achse + 41}v10`} /><text x={rechts ? X(rand[1]) + 7 : Math.max(58, X(rand[0]) - 7)} y={achse + 47} style={{ textAnchor: rechts ? "start" : "end" }}>Streuung</text></>}</g>
        </svg>
        <div className="mzd-knoepfe" style={{ top: `${(knoepfe / H) * 100}%` }}>
          {stuecke.map((g, i) => {
            const ort = { width: `${100 / je}%`, height: "50%" }, inhalt = <span className="taler"><b>{g}</b><small>g</small></span>;
            return spielt ? <button key={i} type="button" data-keep-enter style={ort} aria-pressed={!!stand.weg[i]} aria-label={`${g} g, ${stand.weg[i] ? "gestohlen, zurücklegen" : "stehlen"}`} onClick={() => nimm(i)}>{inhalt}</button> : <span key={i} className="mzd-knopf" style={ort} data-weg={stand.weg[i] || undefined}>{inhalt}</span>;
          })}
        </div>
      </div>
      {(spielt || imSpiel) && <p className={"knb-noch fussnote" + (spielt ? "" : " aus")}>{n ? `${n} ${n === 1 ? "Stück" : "Stücke"} gestohlen, zusammen ${stuecke.reduce((a, g, i) => a + (stand.weg[i] ? g : 0), 0)} g` : "Noch nichts gestohlen"}</p>}
    </div>
  );
}
