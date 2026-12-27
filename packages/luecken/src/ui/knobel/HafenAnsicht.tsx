// Hafen: oben der Wasserstand über der Zeit, darunter je Karte ein Balken, so lang wie sie den Kran braucht. Nach „Prüfen“ läuft die Zeit durch, jedes Schiff
// fährt bei seiner Abfahrt auf dem Wasser los; das erste, das nicht wegkommt, hält alles an. Fehlt ein Stück der Kurve, wird es dabei weitergezeichnet.
import { abfahrten, haengt, komma, ladezeit, schiffText, uhrzeit, wasser, type HafenBrett, type Schiff } from "../../content/knobel/art-hafen";
import { useAblauf } from "./lage";
import { Steckreihe, useReihen } from "./Steckreihe";
import type { BrettProps } from "./typen";
import { useTasten, useZiehen } from "./useZiehen";
import "./hafen.css";

const LINKS = 30, BREIT = 330, OBEN = 12, HOCH = 104, r2 = (x: number) => Math.round(x * 100) / 100;
const Boot = ({ mast }: { mast: boolean }) => <g className="hfn-boot">{mast ? <path className="hfn-mast" d="M0,-4V-21M1,-20l9,12H1Z" /> : <path className="hfn-haus" d="M-5,-4V-11H4V-4M1,-11V-15H4V-11" />}<path d="M-13,-4H13L9,4H-9Z" /></g>;
const Karte = ({ k }: { k: Schiff }) => (
  <><span className="hfn-name">{k.name}</span><span className="hfn-dauer">{k.stunden} h</span>{k.art && <span className="hfn-tiefe">{k.art === "mast" && <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1,4Q7,-1 13,4M7,5V12M3.5,12.5h7" /></svg>}{k.art === "tief" ? "ab" : "bis"} {komma(k.meter!)} m</span>}</>
);

export default function HafenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<HafenBrett>) {
  const spielt = !!onStand, t = useAblauf(), folge = stand.faecher[0], n = brett.karten.length, ganz = ladezeit(brett), je = n > 6 ? 4 : 3, da = new Set(folge);
  const steck = useReihen({ spielt, reihen: [folge], hoechstens: [n], setze: ([neu]) => onStand?.({ art: "hafen", faecher: [neu] }) });
  const ziehen = useZiehen(spielt, ({ stueck, fach }) => { if (fach !== null || da.has(stueck)) steck.ablegen(stueck, fach); });
  useTasten(spielt, (taste) => {
    if (taste === "Backspace" || taste === "Delete") return steck.zurueck();
    const k = Number(taste) - 1;
    if (!/^[1-9]$/.test(taste) || k >= n) return false;
    if (!da.has(k)) steck.druecke(k);
    return true;
  });
  const ab = abfahrten(brett, folge), stopp = t === null ? -1 : haengt(brett, folge), ende = stopp < 0 ? ganz : ab[stopp], uhr = t === null ? null : t >= 1 ? ende : Math.min(1, t / 0.95) * ende;
  const X = (h: number) => LINKS + (h / ganz) * BREIT, unten = brett.mitte - 2.5, Y = (m: number) => OBEN + HOCH - ((m - unten) / 5) * HOCH, boden = OBEN + HOCH, balken = boden + 21;
  const kurve = (von: number, bis: number) => { const viele = Math.max(2, Math.ceil((bis - von) * 6) + 1); return Array.from({ length: viele }, (_, i) => { const h = von + ((bis - von) * i) / (viele - 1); return `${r2(X(h))},${r2(Y(wasser(brett, h)))}`; }).join("L"); };
  const sichtbar = Math.max(brett.kurveBis ?? ganz, uhr ?? 0), schritt = ganz > 24 ? 4 : 2, k = stopp >= 0 ? brett.karten[folge[stopp]] : null, fest = uhr === ende && k;
  // Beschriftung der nötigen Tiefe in die breiteste Lücke zwischen den Schiffen
  const orte = ab.filter((_, i) => i <= stopp && brett.karten[folge[i]].art).map(X), luecken = [LINKS, ...orte.map((x, i) => x + (i === orte.length - 1 ? 21 : 11))].map((x, i) => [x, (orte[i] ?? LINKS + BREIT + 11) - 11]), breit = luecken.map(([x, y]) => y - x), [frei0, frei1] = luecken[breit.indexOf(Math.max(...breit))], frei = (frei0 + frei1) / 2;
  const wort = `Wasserstand von 0 Uhr an, Hochwasser um ${brett.hochwasser} Uhr mit ${brett.mitte + 2} Metern, Niedrigwasser sechs Stunden später mit ${brett.mitte - 2} Metern${brett.kurveBis ? `, gezeichnet bis ${brett.kurveBis} Uhr` : ""}.`;
  return (
    <div className={"knb knb-hafen" + (je > 3 ? " vier" : "")}>
      <div className="hfn-bild">
        <svg viewBox="0 0 366 160" role="img" aria-label={wort}>
          {Array.from({ length: 11 }, (_, i) => unten + i / 2).map((m) => <path key={m} className={"hfn-gitter" + (Number.isInteger(m) ? " ganz" : "")} d={`M${LINKS},${r2(Y(m))}H${LINKS + BREIT}`} />)}
          {Array.from({ length: Math.floor(ganz) + 1 }, (_, h) => <path key={h} className={"hfn-gitter" + (h % schritt ? "" : " ganz")} d={`M${r2(X(h))},${OBEN}V${boden}`} />)}
          <path className="hfn-wasser" d={`M${X(0)},${boden}L${kurve(0, sichtbar)}L${r2(X(sichtbar))},${boden}Z`} />
          <path className="hfn-kurve" d={`M${kurve(0, sichtbar)}`} />
          {[0, 1, 2, 3, 4].map((i) => { const m = Math.ceil(unten) + i; return <text key={m} className="hfn-zahl" x={LINKS - 5} y={r2(Y(m))} style={{ textAnchor: "end" }}>{m}</text>; })}
          <text className="hfn-zahl" x="3" y="6" style={{ textAnchor: "start" }}>m</text>
          {Array.from({ length: Math.floor(ganz / schritt) + 1 }, (_, i) => i * schritt).map((h) => <text key={h} className="hfn-zahl" x={r2(X(h))} y={boden + 10}>{h % 24}</text>)}
          <text className="hfn-zahl" x="0" y={boden + 10} style={{ textAnchor: "start" }}>Uhr</text>
          <rect className="hfn-spur" x={LINKS + 0.8} y={balken} width={BREIT - 1.6} height="19" rx="3" />
          {folge.map((nr, i) => { const c = brett.karten[nr], von = i ? ab[i - 1] : 0; return <g key={nr} className={"hfn-balken" + (c.art ? "" : " pause") + (i === stopp && fest ? " falsch" : "")}><path className="hfn-lot" d={`M${r2(X(ab[i]))},${OBEN}V${boden + 3}m0,14V${balken}`} /><rect x={r2(X(von) + 0.8)} y={balken} width={r2((c.stunden / ganz) * BREIT - 1.6)} height="19" rx="3" /><text x={r2(X((von + ab[i]) / 2))} y={balken + 10}>{i + 1}</text></g>; })}
          {fest && <><path className="hfn-noetig" d={`M${LINKS},${r2(Y(k.meter!))}H${LINKS + BREIT}`} /><text className="hfn-noetigzahl" x={r2(frei)} y={r2(Y(k.meter!) - 9)}>{schiffText(k).split(", ")[1]}</text></>}
          {uhr !== null && folge.map((nr, i) => { const c = brett.karten[nr]; return c.art && uhr >= ab[i] && (stopp < 0 || i <= stopp) ? <g key={nr} transform={`translate(${r2(X(ab[i]))} ${r2(Y(wasser(brett, ab[i])))})`}><g transform="scale(.82)"><Boot mast={c.art === "mast"} /></g>{i === stopp && <g className="hfn-kreuz" transform="translate(12 -14)"><circle r="7.5" /><path d="M-2.8,-2.8l5.6,5.6M2.8,-2.8l-5.6,5.6" /></g>}</g> : null; })}
          {uhr !== null && t !== null && t < 1 && <path className="hfn-jetzt" d={`M${r2(X(uhr))},${OBEN - 6}V${balken + 19}`} />}
        </svg>
      </div>
      <Steckreihe steck={steck} reihe={folge} je={je} spielt={spielt} ziehen={ziehen} was="Platz" inhalt={(nr) => <Karte k={brett.karten[nr]} />} name={(nr, i) => `${brett.karten[nr].name}, ${schiffText(brett.karten[nr])}, fertig um ${uhrzeit(ab[i])}`} klasse={(_, i) => (i === stopp && fest ? "falsch" : uhr !== null && t !== null && t < 1 && uhr <= ab[i] && uhr > (i ? ab[i - 1] : -1) ? "jetzt" : "")} unter={(_, i) => <span className="hfn-uhrzeit">{i === null ? "" : uhrzeit(ab[i])}</span>} />
      {(imSpiel || spielt || !da.size) && (
        <div className={"hfn-vorrat" + (spielt || !imSpiel ? "" : " aus")} style={{ "--je": je } as React.CSSProperties} role="group" aria-label="Karten">
          {brett.karten.map((c, nr) => <span key={nr} className="hfn-fach">{!da.has(nr) && <button type="button" className="knb-karte hfn-karte" data-keep-enter disabled={!spielt} aria-label={`${c.name}, ${schiffText(c)}`} {...ziehen.greife(nr)} style={ziehen.stil(nr)} onClick={ziehen.klick(() => steck.druecke(nr))}><Karte k={c} /></button>}</span>)}
        </div>
      )}
    </div>
  );
}
