// Brettart „falten“: die Decke als Quader in schräger Sicht, daneben zum Vergleich eine Katze im selben Maßstab. Beim Falten klappt das Stück wirklich um.
// Nach „Prüfen“ stellen sich die drei Kanten nebeneinander auf: beim Würfel gleich hoch, bei der Kiste neben den Kanten der Kiste.
import { buchstabe, falte, gefaltet, masseText, paket, seite, teiler, ZUEGE, type FaltenBrett, type Masse, type Zug } from "../../content/knobel/art-falten";
import { MitFuss, useHinweis, useZug } from "./EbenenTeile";
import { teil, useAblauf, useLage } from "./lage";
import { masse, type BrettProps } from "./typen";
import "./falten.css";

const WEIT = 366, H = 214, BODEN = H - 30, A = 0.42, B = 0.3, KATZE = 46;
type V = readonly [number, number, number];
const TEXT: Record<Zug, string> = { l: "Länge halbieren", L: "Länge dritteln", b: "Breite halbieren", B: "Breite dritteln" };
/** Quader [x, y, z]-Bereich, gedreht um eine Kante: achse 0 = in der Länge umgeklappt, 1 = in der Breite; w in Grad, um (h, z0) */
interface Stueck { von: V; bis: V; klapp?: { achse: 0 | 1; h: number; z0: number; w: number; richtung: 1 | -1 } }

export default function FaltenAnsicht({ brett, stand, onStand }: BrettProps<FaltenBrett>) {
  const spielt = !!onStand, vier = brett.decken.length > 1, zuege = stand.wahl === null ? "" : stand.zuege[stand.wahl], schluessel = `${stand.wahl}${zuege}`, p = paket(brett, stand), decke = stand.wahl === null ? null : brett.decken[stand.wahl], [hinweis] = useHinweis(schluessel);
  const u = useZug(schluessel, 0.75, spielt && zuege.length > 0), z = zuege.at(-1), vorher = decke && u < 1 && z ? gefaltet(decke, zuege.slice(0, -1)) : null, m: Masse = vorher ?? p ?? [200, 100, 2];
  const t = useAblauf(), { ablauf } = useLage(), da = t !== null && !!p, gut = da && ablauf?.status === "ok", neben = da ? teil(t, 0, 0.25) : 0;

  // ---- Maßstab: Paket und Katze passen immer ganz ins Bild; beim Vergleichen rückt das Paket nach links ----
  const fuer = (q: Masse, breit: number, oben = 0) => Math.min((breit - 76) / (q[0] + A * q[1] + KATZE), (BODEN - 34) / Math.max(q[2] + B * q[1] + oben, 30)), rechts = 176 * neben, zu = vorher ? teil(u, 0.76, 1) : 0;
  // solange ein Stück hochklappt, muss es unter den oberen Rand passen; danach wächst das Bild auf das neue Paket
  const a0 = z ? seite(z) : 0, k0 = z ? teiler(z) : 2, klapphoehe = (BODEN - 30) / (m[a0] / k0 + m[2] * 2 + B * m[1]), misch = (x: number, y: number, w: number) => x * (y / x) ** w, ruhe = fuer(m, WEIT);
  const s = vorher ? misch(misch(ruhe, Math.min(ruhe, klapphoehe), teil(u, 0, 0.2)), fuer(p!, WEIT), zu) : fuer(p ?? m, WEIT) * (1 - neben) + fuer(p ?? m, WEIT - 150, 42) * neben, gross = vorher ? m.map((n, i) => n + (p![i] - n) * zu) : m;
  const schub = vorher && k0 === 3 ? (m[a0] / 3) * zu : 0, x0 = 34 + (WEIT - rechts * 0.86 - 76 - (gross[0] + A * gross[1] + KATZE) * s) / 2, P = ([x, y, h]: V) => `${(x0 + (x - (a0 ? 0 : schub) + A * (y - (a0 ? schub : 0))) * s).toFixed(1)} ${(BODEN - (h + B * (y - (a0 ? schub : 0))) * s).toFixed(1)}`;
  const stuecke = ((): Stueck[] => {
    const ganz: Stueck = { von: [0, 0, 0], bis: m };
    if (!vorher || !z) return [ganz];
    const a = seite(z), k = teiler(z), l = m[a], d = m[2], schnitt = (v: number, b: number): Stueck => ({ von: a ? [0, v, 0] : [v, 0, 0], bis: a ? [m[0], b, d] : [b, m[1], d] });
    if (k === 2) return [schnitt(0, l / 2), { ...schnitt(l / 2, l), klapp: { achse: a, h: l / 2, z0: d, w: 180 * teil(u, 0, 0.9), richtung: 1 } }];
    const erst = { ...schnitt((2 * l) / 3, l), klapp: { achse: a, h: (2 * l) / 3, z0: d, w: 180 * teil(u, 0, 0.5), richtung: 1 as const } }, dann = { ...schnitt(0, l / 3), klapp: { achse: a, h: l / 3, z0: 1.5 * d, w: 180 * teil(u, 0.45, 0.95), richtung: -1 as const } }, mitte = schnitt(l / 3, (2 * l) / 3);
    return dann.klapp.w > 0 ? [mitte, erst, dann] : [dann, mitte, erst];
  })();
  const zeichne = ({ von, bis, klapp }: Stueck, i: number) => {
    const w = klapp ? (klapp.w * Math.PI) / 180 : 0, dreh = (v: V): V => { if (!klapp || !w) return v; const a = klapp.achse, dx = v[a] - klapp.h, dz = v[2] - klapp.z0, r = klapp.richtung, c = Math.cos(w), sn = Math.sin(w) * r, o = [...v] as [number, number, number]; o[a] = klapp.h + dx * c - dz * sn; o[2] = klapp.z0 + dx * sn + dz * c; return o; };
    const e = (a: 0 | 1, b: 0 | 1, c: 0 | 1): V => [a ? bis[0] : von[0], b ? bis[1] : von[1], c ? bis[2] : von[2]];
    const flaechen: [string, V[]][] = [["vorn", [e(0, 0, 0), e(1, 0, 0), e(1, 0, 1), e(0, 0, 1)]], ["hinten", [e(1, 1, 0), e(0, 1, 0), e(0, 1, 1), e(1, 1, 1)]], ["rechts", [e(1, 0, 0), e(1, 1, 0), e(1, 1, 1), e(1, 0, 1)]], ["links", [e(0, 1, 0), e(0, 0, 0), e(0, 0, 1), e(0, 1, 1)]], ["oben", [e(0, 0, 1), e(1, 0, 1), e(1, 1, 1), e(0, 1, 1)]], ["unten", [e(0, 1, 0), e(1, 1, 0), e(1, 0, 0), e(0, 0, 0)]]];
    const offen = flaechen.map(([name, l]) => { const q = l.map(dreh), [o, f, , g] = q, x = [0, 1, 2].map((k) => f[k] - o[k]), y = [0, 1, 2].map((k) => g[k] - o[k]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return { name, q, vorn: A * n[0] - n[1] + B * n[2] > 1e-9, licht: n[2] / (Math.hypot(...n) || 1) }; }).filter((f) => f.vorn);
    return <g key={i}>{offen.map((f) => <path key={f.name} className={`filz ${f.licht > 0.5 ? "hell" : f.name === "rechts" || f.name === "links" ? "dunkel" : ""}`} d={`M${f.q.map(P).join("L")}Z`} />)}</g>;
  };
  // Lagen im fertigen Paket: feine Linien, solange man sie unterscheiden kann
  const lagen = p && decke && !vorher ? p[2] / decke[2] : 0, je = decke ? decke[2] * s : 0, linien = lagen > 1 && je >= 2.6 ? Array.from({ length: lagen - 1 }, (_, i) => (i + 1) * decke![2]).map((h) => `M${P([0, 0, h])}L${P([m[0], 0, h])}L${P([m[0], m[1], h])}`).join("") : "";
  const fertig = p && !vorher ? p : null, kx = x0 + (gross[0] + A * gross[1]) * s + 32, ort = (v: V) => P(v).split(" ").map(Number), [lx, ly] = ort([m[0] / 2, 0, 0]), [bx, by] = ort([m[0], m[1] / 2, 0]), [dx, dy] = ort([0, 0, m[2] / 2]);
  const kanten = (q: Masse) => [...q].sort((a, b) => a - b), eigen = fertig ? (brett.kiste ? kanten(fertig) : fertig) : null, ziel = brett.kiste ? kanten(brett.kiste) : null;
  return (
    <MitFuss
      klasse={"knb-falten" + (vier ? " vier" : "")} spielt={spielt} hinweis={hinweis}
      oben={vier && spielt ? <div className="falt-decken" role="group" aria-label="Decken">{brett.decken.map((d, i) => <button key={i} type="button" data-keep-enter aria-pressed={stand.wahl === i} className={stand.wahl === i ? "an" : ""} aria-label={`Decke ${buchstabe(i)}, ${d.join(" mal ")}`} onClick={() => stand.wahl !== i && onStand?.({ ...stand, wahl: i })}><b>{buchstabe(i)}</b><span>{masseText(d)}</span></button>)}</div> : undefined}
      mehr={<div className="falt-knoepfe" role="group" aria-label="Falten">{ZUEGE.map((zug) => { const neu = falte(brett, stand, zug); return <button key={zug} type="button" data-keep-enter disabled={!neu || !spielt} onClick={() => neu && onStand?.(neu)}><FaltBild zug={zug} />{TEXT[zug]}</button>; })}</div>}
      feld={
        <div className="knb" style={masse(WEIT / 40, H / 40, vier ? 154 : 102)}>
          <svg className="knb-svg" viewBox={`0 0 ${WEIT} ${H}`} role="img" aria-label={p ? `${vier ? `Decke ${buchstabe(stand.wahl!)}: ` : ""}${p[0]} cm lang, ${p[1]} cm breit, ${p[2]} cm dick, ${zuege.length} ${zuege.length === 1 ? "Faltung" : "Faltungen"}` : "Noch keine Decke gewählt"}>
            {!p ? <text className="leer" x={WEIT / 2} y={H / 2}>Such dir eine Decke aus.</text> : <>
              <text className="titel" x={WEIT / 2} y={13}>{masseText(p)} cm</text>
              <path className="boden" d={`M8 ${BODEN + 0.5}H${WEIT - 8 - rechts * 0.86}`} />
              {stuecke.map(zeichne)}
              {linien && <path className="lagen" d={linien} />}
              {fertig && <g className="masse">
                <text x={lx} y={ly + 14}>{m[0]}</text><text className="anfang" x={bx + 5} y={by + 5}>{m[1]}</text><text className="ende" x={dx - 5} y={dy}>{m[2]}</text>
              </g>}
              <Katze x={gut ? x0 + (m[0] / 2 + (A * m[1]) / 2) * s - (KATZE * s) / 2 + (kx - x0 - ((m[0] + A * m[1]) / 2) * s + (KATZE * s) / 2) * (1 - teil(t!, 0.72, 0.95)) : kx} y={gut ? BODEN - (m[2] + (B * m[1]) / 2) * s * teil(t!, 0.72, 0.95) - 26 * Math.sin(Math.PI * teil(t!, 0.72, 0.95)) : BODEN} g={(KATZE * s) / 46} />
              {da && eigen && <g className="vergleich" transform={`translate(${WEIT - 146} 0)`} opacity={neben}>
                <rect className="tafel" x={0} y={26} width={142} height={BODEN - 20} rx={10} />
                {eigen.map((w, i) => {
                  const groesst = Math.max(...eigen, ...(ziel ?? [])), hoch = (n: number) => Math.max(1.5, ((BODEN - 74) * n) / groesst), auf = teil(t!, 0.2 + i * 0.14, 0.42 + i * 0.14), x = 24 + i * 47, unten = BODEN - 16, passt = ziel ? ziel[i] === w : eigen.every((q) => q === eigen[0]);
                  return <g key={i}>
                    {ziel && <rect className="soll" x={x - 1} y={unten - hoch(ziel[i])} width={16} height={hoch(ziel[i])} />}
                    <rect className={"stab" + (passt ? " passt" : "")} x={ziel ? x - 19 : x - 9} y={unten - hoch(w) * auf} width={18} height={hoch(w) * auf} />
                    <text x={ziel ? x - 10 : x} y={unten - hoch(w) * auf - 9} opacity={auf}>{w}</text>
                    {ziel && !passt && <text className="grau" x={x + 8} y={unten - hoch(ziel[i]) - (Math.abs(hoch(ziel[i]) - hoch(w)) < 14 ? 24 : 9)}>{ziel[i]}</text>}
                  </g>;
                })}
                <path className="boden" d={`M6 ${BODEN - 16}H136`} /><text className="wort" x={71} y={BODEN - 4}>{ziel ? "Paket und Kiste" : "die drei Kanten"}</text>
              </g>}
            </>}
          </svg>
        </div>
      }
    />
  );
}

/** Decke von oben mit den Faltkanten; das Stück, das umklappt, ist heller */
function FaltBild({ zug }: { zug: Zug }) {
  const quer = seite(zug) === 1, drittel = teiler(zug) === 3, [b, h] = [28, 18], teile = drittel ? [1 / 3, 2 / 3] : [1 / 2];
  return <svg viewBox="-1 -1 30 20" aria-hidden="true"><rect className="ganz" width={b} height={h} rx={1.5} />{(drittel ? [0, 2] : [1]).map((i) => { const k = drittel ? 3 : 2; return <rect key={i} className="klappt" x={quer ? 0 : (i * b) / k} y={quer ? (i * h) / k : 0} width={quer ? b : b / k} height={quer ? h / k : h} />; })}<path d={teile.map((q) => (quer ? `M0 ${q * h}H${b}` : `M${q * b} 0V${h}`)).join("")} /></svg>;
}
/** sitzende Katze, 46 cm breit mit Schwanz, Pfoten bei y */
const Katze = ({ x, y, g }: { x: number; y: number; g: number }) => <g className="katze" transform={`translate(${x} ${y}) scale(${g})`}><path d="M8 0C5 -9 7 -20 13 -25C11 -29 10 -33 10.5 -39L15.5 -35.5C17.5 -36.2 20.5 -36.2 22.5 -35.5L27.5 -39C28 -33 27 -29 25 -25C31 -20 33 -10 32 -4C37 -3 41 -6 40 -13C39.7 -16 43.5 -16.5 44 -13.5C45.5 -4 39 0.5 32 0Z" /><path className="gesicht" d="M14.5 -30.5V-29M22.5 -30.5V-29M17.5 -26.5Q18.5 -25.5 19.5 -26.5" /></g>;
