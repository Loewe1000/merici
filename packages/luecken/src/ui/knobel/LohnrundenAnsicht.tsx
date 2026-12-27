// Ansicht der Brettart „lohnrunden“: oben die Kasse als Balken (der goldene Teil gehört dem Chef, die Fahne ist das Ziel), darunter je Abteilung eine
// Säule: so breit wie die Köpfe, so hoch wie der Lohn. Nach „Abstimmen“ stellen sich die Köpfe nach ihrer Änderung auf, der mittlere ist der Median.
// Der Film nach „Prüfen“ spielt die Runden noch einmal ab.
import { Lock, Minus, Plus, Undo2 } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { ablehnung, aenderungen, amZiel, chefLohn, loehneNach, type LohnrundenBrett, lohnsumme, medianDer, rundeZurueck, stelleLohn, stimmeAb, vorbei } from "../../content/knobel/art-lohnrunden";
import { useZug } from "./EbenenTeile";
import { useGleiten } from "./gleiten";
import { teil, useAblauf, wenigerBewegung } from "./lage";
import { masse, type BrettProps } from "./typen";
import { Halteknopf } from "./ZahlenPult";
import "./lohnrunden.css";

const B = 366, H = 388, BODEN = 200, TOPF = 90, KOPF = 11.5;
const ort = (x: number, y: number, w: number, h: number): CSSProperties => ({ left: `${(x / B) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / B) * 100}%`, height: `${(h / H) * 100}%` });
const vz = (x: number) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "0");
const Mensch = ({ x, y, ab }: { x: number; y: number; ab: number }) => <g transform={`translate(${x} ${y})`} className={`mensch a${ab}`}><path d="M-4.6 6.5C-4.6 1.8-2.6.9 0 .9S4.6 1.8 4.6 6.5Z" /><circle cy={-3} r={3.2} /></g>;

export default function LohnrundenAnsicht({ brett, stand, onStand, imSpiel }: BrettProps<LohnrundenBrett>) {
  const { namen, koepfe, kasse, ziel, runden, schutz } = brett, spielt = !!onStand, t = useAblauf(), film = t !== null && t < 1, n = koepfe.length, breit = B / n;
  const gespielt = stand.runden.length, schluss = vorbei(brett, stand), alt = loehneNach(brett, stand), vorschlag = stand.vorschlag;
  // im Film läuft die Zeit durch alle Runden, sonst gleiten die Säulen zum Vorschlag
  const lauf = film ? t * (gespielt + 0.4) : gespielt, hier = Math.min(gespielt, Math.floor(lauf)), weich = teil(lauf - hier, 0.2, 0.9);
  const vonLoehne = loehneNach(brett, stand, hier), zuLoehne = loehneNach(brett, stand, Math.min(gespielt, hier + 1));
  const jetzt = useGleiten(vorschlag, 0.25), zeigt = film ? vonLoehne.map((x, i) => x + (zuLoehne[i] - x) * weich) : jetzt;
  const [oben] = useGleiten([Math.max(6, ...vorschlag, ...alt, ...(film ? stand.runden.flat() : []))], 0.25), hoch = (x: number) => Math.min(1.04, x / oben) * TOPF;
  const chef = chefLohn(brett, vorschlag), zuTeuer = chef < 0, chefWeich = kasse - lohnsumme(brett, zeigt), px = (x: number) => 8 + (Math.max(0, Math.min(kasse, x)) / kasse) * (B - 16);
  // Abstimmung: gerade angenommen = letzte Runde gegen die davor, abgelehnt = Vorschlag gegen jetzt
  const wahl = film ? 0 : stand.wahl, vorher = wahl === 1 ? loehneNach(brett, stand, gespielt - 1) : alt, reihe = wahl ? aenderungen(brett, vorher, vorschlag) : [], koepfeAlle = koepfe.reduce((a, b) => a + b, 0);
  const z = useZug(`${stand.wahl}.${gespielt}.${stand.wahl ? vorschlag.join() : ""}`, 1.6, wahl > 0), stellt = teil(z, 0.25, 0.75), mitte = (koepfeAlle - 1) / 2, sagt = wahl ? ablehnung(brett, vorher, vorschlag) : null;
  const kopfX = (ab: number, k: number) => (ab + 0.5) * breit + (k - (koepfe[ab] - 1) / 2) * KOPF, platz = Math.min(24, (B - 8) / koepfeAlle), reiheX = (i: number) => B / 2 + (i - mitte) * platz;
  const dafuer = reihe.filter((p) => p.um > 0).length;
  const satz = film ? `Runde ${Math.min(gespielt, hier + 1)}` : wahl && z >= 0.75 ? (sagt ?? `${dafuer} von ${koepfeAlle} bekommen mehr. Der Median ist ${medianDer(reihe)}.`) : wahl ? "" : schluss ? (amZiel(brett, stand) ? "Dein Ziel ist erreicht." : "Alle Runden sind vorbei.") : zuTeuer ? `Es fehlen ${-chef} Taler in der Kasse.` : "";
  const frei = spielt && !schluss, reiheUnten = useRef<HTMLSpanElement>(null), zaehlt = spielt && wahl > 0;
  // am Handy liegt die Reihe mit dem Median sonst unter dem Rand
  useEffect(() => { if (zaehlt) reiheUnten.current?.scrollIntoView({ block: "nearest", behavior: wenigerBewegung() ? "auto" : "smooth" }); }, [zaehlt, gespielt]);
  return (
    <div className="knb knb-lohnrunden" style={masse(B / 40, H / 40)}>
      <div className="lrn-feld">
        <svg className="knb-svg" viewBox={`0 0 ${B} ${H}`} role="img" aria-label={`Runde ${Math.min(runden, gespielt + (schluss ? 0 : 1))} von ${runden}. ${namen.map((w, i) => `${w}: ${koepfe[i]} Köpfe, jetzt ${alt[i]}, Vorschlag ${vorschlag[i]} Taler`).join("; ")}. Dein Lohn: ${chef} Taler, Ziel ${ziel}.${satz ? ` ${satz}` : ""}`}>
          {/* Kasse */}
          <text className="titel" x={8} y={11}>Dein Lohn</text><text className={"zahl gross" + (zuTeuer ? " zuviel" : "")} x={82} y={11.5}>{film ? Math.round(chefWeich) : String(chef).replace("-", "−")}</text><text className="leise" x={B - 8} y={11} style={{ textAnchor: "end" }}>Kasse {kasse} Taler</text>
          <rect className="kasse" x={8} y={24} width={B - 16} height={20} rx={4} />
          {koepfe.map((k, i) => { const davor = koepfe.slice(0, i).reduce((a, q, j) => a + q * zeigt[j], 0), x0 = px(chefWeich + davor), x1 = px(chefWeich + davor + k * zeigt[i]); return x1 - x0 > 0.3 && <rect key={i} className={`anteil a${i}`} x={x0} y={24} width={x1 - x0} height={20} />; })}
          <rect className="gold" x={8} y={24} width={Math.max(0, px(chefWeich) - 8)} height={20} rx={4} />
          <path className="ziel" d={`M${px(ziel)} 48V19`} /><text className="leise zieltext" x={px(ziel)} y={56} style={{ textAnchor: px(ziel) > B - 40 ? "end" : "middle" }}>Ziel {ziel}</text>
          {/* Säulen: Lohn von jetzt gestrichelt */}
          {namen.map((w, i) => {
            const x = i * breit, b = koepfe[i] * KOPF + 2, l = x + (breit - b) / 2;
            return (
              <g key={w}>
                <rect className={`saeule a${i}`} x={l} y={BODEN - hoch(zeigt[i])} width={b} height={hoch(zeigt[i])} />
                <path className="alt" d={`M${l - 5} ${BODEN - hoch(film ? vonLoehne[i] : alt[i])}H${l + b + 5}`} />
                <text className="zahl" x={x + breit / 2} y={BODEN - Math.max(hoch(zeigt[i]), film ? 0 : hoch(alt[i])) - 11}>{film ? zuLoehne[i] : vorschlag[i]}</text>
                {Array.from({ length: koepfe[i] }, (_, k) => <Mensch key={k} x={kopfX(i, k)} y={BODEN + 8} ab={i} />)}
                <text className="name" x={x + breit / 2} y={BODEN + 24}>{w}</text>
              </g>
            );
          })}
          <path className="boden" d={`M4 ${BODEN}H${B - 4}`} />
        </svg>
        {/* Rundenleiste */}
        <ol className="lrn-runden" style={ort(4, 66, B - 8, 24)}>{Array.from({ length: runden + 1 }, (_, r) => { const da = film ? r <= hier : r <= gespielt; return <li key={r} className={(da ? "da" : "") + (!film && !schluss && r === gespielt + 1 ? " dran" : "")}>{r ? `Runde ${r}` : "Start"}{da ? <b>{chefLohn(brett, loehneNach(brett, stand, r))}</b> : null}</li>; })}</ol>
        {(spielt || imSpiel) && namen.map((w, i) => (
          <div key={w} className={"lrn-stufen" + (frei ? "" : " aus")} style={ort(i * breit + (breit - Math.min(breit, 104)) / 2, 231, Math.min(breit, 104), 45)}>
            <Halteknopf name={`${w}: 1 Taler weniger`} klasse="lrn-stufe" aus={!frei || vorschlag[i] <= 0} tun={() => onStand?.(stelleLohn(stand, i, -1))}><Minus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
            <Halteknopf name={`${w}: 1 Taler mehr`} klasse="lrn-stufe" aus={!frei || (vorschlag[i] + 1) * koepfe[i] > kasse} tun={() => onStand?.(stelleLohn(stand, i, 1))}><Plus size={20} strokeWidth={2.6} aria-hidden="true" /></Halteknopf>
          </div>
        ))}
        {schutz !== undefined && <span className="lrn-schloss" style={ort(schutz * breit + breit / 2 - 40, BODEN + 17, 14, 14)}><Lock aria-label="geschützt" /></span>}
        <span ref={reiheUnten} className="lrn-ende" style={ort(0, 348, B, 40)} />
        <p className="lrn-satz" role="status" style={ort(4, 328, B - 8, 18)}>{satz}</p>
        {(spielt || imSpiel) && (
          <div className={"lrn-tun" + (spielt ? "" : " aus")} style={ort(0, 280, B, 44)}>
            <button type="button" className="knb-wahl" data-keep-enter disabled={!spielt || !gespielt} onClick={() => onStand?.(rundeZurueck(stand))}><Undo2 size={18} aria-hidden="true" />Runde zurück</button>
            <button type="button" className="knb-wahl haupt" data-keep-enter disabled={!frei || zuTeuer || stand.wahl === 2} onClick={() => onStand?.(stimmeAb(brett, stand))}>Abstimmen</button>
          </div>
        )}
        <svg className="knb-svg lrn-stimmen" viewBox={`0 0 ${B} ${H}`} aria-hidden="true">
          {/* Abstimmung: Köpfe wandern über die Knöpfe hinweg in die Reihe, links wer am meisten verliert */}
          {wahl > 0 && reihe.map((p, i) => {
            const gut = p.um > 0, x = kopfX(p.ab, p.kopf) + (reiheX(i) - kopfX(p.ab, p.kopf)) * stellt, y = BODEN + 8 + (363 - BODEN - 8) * stellt, stelle = i === mitte && z >= 0.75;
            return <g key={`${p.ab}.${p.kopf}`} transform={`translate(${x} ${y})`} className={"stimme" + (gut ? " mehr" : "") + (stelle ? " mitte" : "")} style={{ opacity: Math.min(1, z * 6) }}><rect x={-platz / 2 + 0.8} y={-13} width={platz - 1.6} height={26} rx={4} /><path className="pfeil" d={gut ? "M0 -10l3.6 5h-7.2z" : p.um < 0 ? "M0 -5l3.6 -5h-7.2z" : "M-3.6 -8.5h7.2v2h-7.2z"} /><text y={4.5}>{vz(p.um)}</text></g>;
          })}
          {wahl > 0 && z >= 0.75 && <text className="leise" x={B / 2} y={382}>Median</text>}
        </svg>
      </div>
    </div>
  );
}
