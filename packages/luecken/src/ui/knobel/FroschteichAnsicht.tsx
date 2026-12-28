// Ansicht der Brettart „froschteich“: Der Frosch springt über Steine und landet genauso weit dahinter. Führt ein Weg aus dem Teich, fährt das Bild beim
// Springen zurück, damit man die ganze Reise sieht; sonst sitzt er mit Koordinaten am Ufer.
import { useState } from "react";
import { gleicherPunkt, type Punkt, type Zelle } from "../../content/knobel";
import { folgeVon, imTeich, landungen, sperre, steineVon, versetzt, type FroschteichBrett, type FroschteichStand } from "../../content/knobel/art-froschteich";
import { eigeneArt } from "../../content/knobel/arten";
import { ortText } from "../../content/knobel/raum";
import { Ebene } from "./Ebene";
import { FUSS, MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { massstab, Schild, zwischen } from "./GitterTeile";
import { teil, useAblauf, useLage } from "./lage";
import type { BrettProps } from "./typen";
import "./froschteich.css";

const RAND = 0.8;
/** Plätze, von denen am Ende noch zwei blasse Frösche mitspringen: auch sie kommen heim */
const MIT: Zelle[] = [[1, 1], [9, 3], [5, 6], [2, 5]];

const Tier = () => <><path className="bein" d="M-8 -2Q-15 -1 -13 4H-5M8 -2Q15 -1 13 4H5" strokeWidth={1.6} /><ellipse className="leib" cy={-5} rx={10.5} ry={7.8} strokeWidth={1.4} /><circle className="leib" cx={-5} cy={-13} r={4} strokeWidth={1.4} /><circle className="leib" cx={5} cy={-13} r={4} strokeWidth={1.4} /><circle className="auge" cx={-4.6} cy={-13.4} r={1.8} /><circle className="auge" cx={5.4} cy={-13.4} r={1.8} /><path className="mund" d="M-5 -5Q0 -1 5 -5" strokeWidth={1.4} /></>;

export default function FroschteichAnsicht({ brett: b, stand, onStand }: BrettProps<FroschteichBrett>) {
  const { form, xMax, yMax } = b, spielt = !!onStand, schluessel = JSON.stringify(stand), t = useAblauf(), { ablauf } = useLage(), ok = ablauf?.status === "ok", [hinweis, sag] = useHinweis(schluessel);
  const steine = steineVon(b, stand), folge = folgeVon(b, stand), start = stand.start, stein = form === "stein";
  // freie Probe bei „stein“: die letzten drei bleiben blass stehen
  const [proben, setProben] = useState<{ von: Zelle; nach: Zelle; zu: string; n: number }[]>([]), probe = proben.at(-1), pt = useZug(`${probe?.n ?? 0}`, 2.4, stein), probt = !!probe && probe.zu === schluessel && pt < 1 && t === null;
  const st = useZug(stein ? "" : `${stand.folge.length}`, 0.42, !stein && t === null);
  const weg = start ? landungen(start, steine, folge) : [], n = folge.length;
  // reise = wie viele Sprünge schon gezeigt sind (null = Ruhebild)
  const lauf = t !== null && t < 1 ? t : probt ? pt : null, reise = lauf === null ? null : Math.max(0, Math.min(n, ((lauf - 0.1) / 0.78) * n));
  const mit = stein && ok && t !== null ? MIT.filter((p) => !gleicherPunkt(p, start) && !steine.some((s) => gleicherPunkt(p, s))).slice(0, 2) : [], mitWege = mit.map((p) => landungen(p, steine, folge));
  // so weit fährt das Bild zurück
  const rahmen = (l: readonly (readonly number[])[]) => { const [x0, x1, y0, y1] = [Math.min(0, ...l.map((p) => p[0])), Math.max(xMax, ...l.map((p) => p[0])), Math.min(0, ...l.map((p) => p[1])), Math.max(yMax, ...l.map((p) => p[1]))]; return [Math.min(1, (xMax + 2 * RAND) / (x1 - x0 + 2 * RAND), (yMax + 2 * RAND) / (y1 - y0 + 2 * RAND)), (x0 + x1) / 2, (y0 + y1) / 2]; };
  // sind alle zu Hause, zeigt das Schlussbild nur noch den eigenen Weg
  const bleibt = ok && t === 1 && !spielt, schluss = bleibt ? 1 : lauf === null || !ok || probt ? 0 : teil(lauf, 0.88, 1), eigen = rahmen(weg), [ganz, zx, zy] = rahmen([...weg, ...mitWege.flat()]).map((z, i) => z + (eigen[i] - z) * schluss);
  const fern = bleibt ? 1 : lauf === null ? 0 : teil(lauf, 0, 0.1) * (ok && !probt ? 1 : 1 - teil(lauf, 0.9, 1)), s = 1 + (ganz - 1) * fern, mx = xMax / 2, my = yMax / 2, cx = mx + (zx - mx) * fern, cy = my + (zy - my) * fern;
  const lage = `translate(${mx} ${-my}) scale(${s}) translate(${-cx} ${cy})`, zeigtWeg = reise !== null || !stein || t === 1;
  // im Ruhebild sitzt er bei einer Landung weit draußen dort am Ufer, wo der Sprung das Bild verlässt
  const klemm = (p: readonly number[], von?: readonly number[]): Zelle => {
    if (fern > 0) return [p[0], p[1]];
    const grenze = [[-RAND + 0.34, xMax + RAND - 0.34], [-RAND + 0.3, yMax + RAND - 0.5]], drin = (q: readonly number[]) => q.every((z, i) => z >= grenze[i][0] && z <= grenze[i][1]);
    if (!von || !drin(von) || drin(p)) return p.map((z, i) => Math.max(grenze[i][0], Math.min(grenze[i][1], z))) as Zelle;
    const u = Math.min(...p.map((z, i) => (z > grenze[i][1] ? (grenze[i][1] - von[i]) / (z - von[i]) : z < grenze[i][0] ? (grenze[i][0] - von[i]) / (z - von[i]) : 1)));
    return [von[0] + (p[0] - von[0]) * u, von[1] + (p[1] - von[1]) * u];
  };
  const wo = (w: Zelle[], f: number): { bei: Punkt; hopp: number } => { const i = Math.min(w.length - 2, Math.floor(f)), u = teil(f - i, 0.06, 0.8); return w.length < 2 ? { bei: klemm(w[0]), hopp: 0 } : { bei: zwischen(klemm(w[i], w[i - 1]), klemm(w[i + 1], w[i]), u), hopp: u > 0.999 ? 0 : Math.sin(Math.PI * u) }; };
  const jetzt = !start ? null : reise !== null ? wo(weg, reise) : stein ? (t === 1 ? { bei: klemm(weg[n], weg[n - 1]), hopp: 0 } : { bei: start as Punkt, hopp: 0 }) : wo(weg, n - 1 + (t === null ? st : 1));
  const bogen = reise === null ? n - (stein ? 0 : 1 - (t === null ? st : 1)) : reise, ende = start && (reise === null || reise >= n) ? weg[n] : null, draussen = ende && !imTeich(b, ende);

  const gib = (neu: Partial<FroschteichStand>, m?: boolean) => { const neuer = { ...stand, ...neu }; if (eigeneArt("froschteich")!.passt(b, neuer)) onStand?.(neuer, m); };
  const tippe = (p: Punkt) => {
    if (stein) { gib({ start: [p[0], p[1]] }); return; }
    const genau = steine.findIndex((q) => gleicherPunkt(p, q));
    if (!start) { if (genau >= 0) sag(`Dort liegt Stein ${genau + 1}. Der Frosch braucht einen freien Platz.`); else gib({ start: [p[0], p[1]] }); return; }
    const nah = genau >= 0 ? genau : steine.map((q, i) => ({ i, d: Math.hypot(q[0] - p[0], q[1] - p[1]) + (folge.includes(i) ? 5 : 0) })).sort((q, r) => q.d - r.d).filter((q) => q.d < 1.5)[0]?.i ?? -1;
    if (nah < 0) { if (form === "platz" && !folge.length) gib({ start: [p[0], p[1]] }); else sag("Tippe auf einen Stein, über den er springen soll."); return; }
    if (folge.at(-1) === nah) { gib({ folge: folge.slice(0, -1) }); return; }
    const grund = sperre(b, stand, nah);
    if (grund) sag(grund); else gib({ folge: [...folge, nah] });
  };
  const belegt = (q: Punkt, ohne = -1) => steine.some((p, i) => i !== ohne && gleicherPunkt(p, q));
  const griffe = !spielt ? [] : stein
    ? [{ id: "frosch", bei: start!, name: "Frosch", erlaubt: { gitter: 1, ausser: (q: Punkt) => belegt(q) } }, ...steine.map((p, i) => ({ id: `${i}`, bei: p as Punkt, name: `Stein ${i + 1}`, erlaubt: { gitter: 1, ausser: (q: Punkt) => belegt(q, i) } }))]
    : form === "platz" && start ? [{ id: "frosch", bei: start as Punkt, name: "Platz des Froschs", erlaubt: { gitter: 1, ausser: (q: Punkt) => belegt(q) || !eigeneArt("froschteich")!.passt(b, { ...stand, start: [q[0], q[1]] }) } }] : [];
  const springe = () => setProben((l) => [...l.slice(-2), { von: start!, nach: weg[n], zu: schluessel, n: (l.at(-1)?.n ?? 0) + 1 }]);
  const letzte = proben.at(-1), weggerueckt = stein ? versetzt(b, stand) : [];

  return (
    <MitFuss
      klasse="knb-gitterbrett knb-froschteich" spielt={spielt} hinweis={hinweis}
      mehr={stein
        ? <><button type="button" className="knb-wegknopf" data-keep-enter disabled={probt} onClick={springe}>Springen</button><p className="knb-noch">{letzte && !probt ? <>von {ortText(letzte.von)} nach {ortText(letzte.nach)}</> : probt ? "" : "Zieh den Frosch oder einen Stein."}</p></>
        : <div className="ft-folge" role="group" aria-label={`Reihenfolge: ${folge.map((i) => i + 1).join(", ") || "noch leer"}`}>{steine.map((_, i) => <span key={i} className={i < n ? "da" : ""}>{i < n ? folge[i] + 1 : ""}</span>)}</div>}
      feld={
        <Ebene
          flaeche={{ xMin: 0, xMax, yMin: 0, yMax, rand: RAND }} erlaubt={{ gitter: 1, ausser: stein ? (q) => belegt(q) : undefined }} spielt={spielt && lauf === null} fuss={FUSS} zeigeGriffe={false} griffe={griffe} onTipp={tippe}
          onGriff={(id, nach, m) => { const p: Zelle = [nach[0], nach[1]]; if (id === "frosch") gib({ start: p }, m); else gib({ steine: steine.map((q, i) => (i === Number(id) ? p : q)) }, m); }}
          name={`Teich mit x von 0 bis ${xMax} und y von 0 bis ${yMax}. ${steine.map((p, i) => `Stein ${i + 1} bei ${p.join(" | ")}`).join(", ")}. ${!start ? "Der Frosch hat noch keinen Platz." : `${stein ? "Frosch" : "Platz des Froschs"} bei ${start.join(" | ")}.`}${!stein && n ? ` Er ist über ${folge.map((i) => i + 1).join(", ")} gesprungen und sitzt bei ${weg[n].join(" | ")}.` : ""}`}
        >
          {({ px, gewaehlt, zieht }) => {
            const k = massstab(px, 40) * Math.min(1.7, 1 / s), an = zieht ?? gewaehlt;
            return (
              <>
                <rect className="wiese" x={-90} y={-90} width={200} height={200} />
                <g transform={lage}>
                  <rect className="wasser" x={-0.46} y={-yMax - 0.46} width={xMax + 0.92} height={yMax + 0.92} rx={0.44} strokeWidth={2 * k} />
                  <path className="netz" d={[...Array.from({ length: xMax + 1 }, (_, x) => `M${x} 0.4V${-yMax - 0.4}`), ...Array.from({ length: yMax + 1 }, (_, y) => `M-0.4 ${-y}H${xMax + 0.4}`)].join("")} strokeWidth={k} />
                  <g className="achsen" aria-hidden="true">{Array.from({ length: xMax + 1 }, (_, x) => <text key={x} x={x} y={0.64} fontSize={Math.max(11.5 / px, 0.2)}>{x}</text>)}{Array.from({ length: yMax + 1 }, (_, y) => <text key={`y${y}`} x={-0.64} y={-y} fontSize={Math.max(11.5 / px, 0.2)}>{y}</text>)}</g>

                  {stein && !probt && t === null && proben.map((p, i) => { const a = p.von, c = p.nach, d = klemm(c, a); return <g key={p.n} className="probe" opacity={0.4 + 0.3 * (i - proben.length + 3) / 2}><path d={`M${a[0]} ${-a[1]}L${c[0]} ${-c[1]}`} strokeWidth={2.2 * k} strokeDasharray={`${5 * k} ${4 * k}`} /><circle className="ab" cx={a[0]} cy={-a[1]} r={5 * k} strokeWidth={2 * k} /><circle className="an" cx={d[0]} cy={-d[1]} r={5.5 * k} /></g>; })}
                  {weggerueckt.map((i) => <ellipse key={i} className="spur" cx={b.steine[i][0]} cy={-b.steine[i][1]} rx={12 * k} ry={10 * k} strokeWidth={1.8 * k} strokeDasharray={`${4 * k} ${3 * k}`} />)}
                  {start && (!stein || zeigtWeg) && <g className={"blatt" + (an === "frosch" ? " an" : "")} transform={`translate(${start[0]} ${-start[1]}) scale(${k})`}><path d="M0 0L12.6 -7.2A14.5 14.5 0 1 1 4.4 -13.8Z" strokeWidth={an === "frosch" ? 3 : 1.6} /></g>}
                  {zeigtWeg && weg.slice(1).map((p, i) => { if (bogen <= i) return null; const a = weg[i], c = zwischen(a, p, reise === null && i === n - 1 && !stein && t === null ? teil(st, 0.06, 0.8) : reise !== null ? teil(reise - i, 0.06, 0.8) : 1), neu = i === Math.ceil(bogen) - 1; return <path key={i} className={"weg" + (neu ? " neu" : "")} d={`M${a[0]} ${-a[1]}L${c[0]} ${-c[1]}`} strokeWidth={(neu ? 3 : 2.2) * k} strokeDasharray={imTeich(b, p) ? undefined : `${5 * k} ${4 * k}`} />; })}
                  {zeigtWeg && weg.slice(1, -1).map((p, i) => bogen >= i + 0.9 && <circle key={i} className="halt" cx={p[0]} cy={-p[1]} r={3.6 * k} strokeWidth={1.4 * k} />)}
                  {steine.map((p, i) => { const weit = !stein && folge.includes(i); return (
                    <g key={i} className={"stein" + (weit ? " fertig" : "") + (an === `${i}` ? " an" : "")} transform={`translate(${p[0]} ${-p[1]}) scale(${k})`}><path d="M-12.5 1C-13 -7 -7 -11 0 -10.6C8 -11 13 -6 12.6 1C12.6 8 6 10.6 -1 10.4C-8 10.6 -12.4 7 -12.5 1Z" strokeWidth={an === `${i}` ? 3 : 1.6} strokeDasharray={weit ? "3.4 2.8" : undefined} /><text y={0.6} fontSize={14}>{i + 1}</text></g>
                  ); })}
                  {mitWege.map((w, i) => { const f = wo(w, reise ?? n); return <g key={i} className="frosch blass" transform={`translate(${f.bei[0]} ${-f.bei[1]}) scale(${k * (1 + 0.3 * f.hopp)}) translate(0 ${5 - 9 * f.hopp})`}><Tier /></g>; })}
                  {jetzt && <g className={"frosch" + (an === "frosch" && stein ? " an" : "")} transform={`translate(${jetzt.bei[0]} ${-jetzt.bei[1]}) scale(${k * (1 + 0.3 * jetzt.hopp)}) translate(0 ${(belegt(ende ?? [-9, -9]) && jetzt.hopp === 0 ? -6 : 5) - 9 * jetzt.hopp})`}><Tier /></g>}
                  {draussen && fern === 0 && (!stein || t === 1) && jetzt?.hopp === 0 && <Schild text={ortText(ende).replace(/[\u00a0\u2060]/g, "")} bei={[jetzt.bei[0] + (jetzt.bei[0] > xMax / 2 ? -1.6 : 1.6), Math.max(-0.2, Math.min(yMax + 0.2, jetzt.bei[1]))]} k={k} g={13} klasse="rot" />}
                </g>
                <rect data-unten x={0} y={-1} width={1} height={1 + RAND} fill="none" />
              </>
            );
          }}
        </Ebene>
      }
    />
  );
}
